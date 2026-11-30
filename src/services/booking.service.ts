import { BookingStatus, Prisma } from '@prisma/client'
import { prisma } from '../config/database'
import { generateBookingNumber } from '../utils/booking.util'
import { getPaginationParams, buildPaginatedMeta } from '../utils/pagination.util'

// ─── Types ────────────────────────────────────────────────────────────────────

interface CreateBookingData {
  serviceId: number
  notes?: string
  scheduledDate?: string | Date
}

interface UpdateBookingStatusData {
  status: BookingStatus
  cancellationReason?: string
}

interface GetBookingsParams {
  page?: number
  limit?: number
  status?: BookingStatus
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

const COMMISSION_RATE = 0.10

// ─── Booking Includes ─────────────────────────────────────────────────────────

const bookingIncludes = {
  service: {
    select: {
      id: true,
      title: true,
      slug: true,
      thumbnail: true,
      price: true,
      priceType: true,
      currency: true,
    },
  },
  agency: {
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      email: true,
      phone: true,
      isVerified: true,
    },
  },
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatar: true,
    },
  },
  payment: {
    select: {
      id: true,
      amount: true,
      currency: true,
      method: true,
      status: true,
      transactionId: true,
      paidAt: true,
    },
  },
} satisfies Prisma.BookingInclude

// ─── Booking Service ──────────────────────────────────────────────────────────

class BookingService {
  /**
   * Create a new booking for a user.
   * Also creates a Commission record at 10% of totalAmount.
   */
  async create(userId: number, data: CreateBookingData) {
    const service = await prisma.service.findFirst({
      where: { id: data.serviceId, isActive: true, deletedAt: null },
      select: {
        id: true,
        agencyId: true,
        price: true,
        title: true,
      },
    })

    if (!service) {
      throw Object.assign(new Error('This service was not found or is no longer available'), { statusCode: 404 })
    }

    const bookingNumber = generateBookingNumber()
    const totalAmount = service.price
    const commissionAmount = new Prisma.Decimal(totalAmount.toNumber() * COMMISSION_RATE)

    const booking = await prisma.booking.create({
      data: {
        bookingNumber,
        userId,
        serviceId: data.serviceId,
        agencyId: service.agencyId,
        totalAmount,
        notes: data.notes ?? null,
        scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : null,
        status: BookingStatus.PENDING,
        commission: {
          create: {
            agencyId: service.agencyId,
            amount: commissionAmount,
            rate: COMMISSION_RATE,
          },
        },
      },
      include: bookingIncludes,
    })

    // Increment agency totalBookings
    await prisma.agency.update({
      where: { id: service.agencyId },
      data: { totalBookings: { increment: 1 } },
    })

    return booking
  }

  /**
   * Get paginated list of bookings.
   * - USER role: filtered to own bookings
   * - AGENCY role: filtered to agency bookings
   * - ADMIN role: all bookings
   */
  async getAll(params: GetBookingsParams, role: string, userId: number) {
    const { page, limit, skip } = getPaginationParams(params as Record<string, unknown>)
    const { status, search, sortBy = 'createdAt', sortOrder = 'desc' } = params

    const where: Prisma.BookingWhereInput = {}

    if (role === 'USER') {
      where.userId = userId
    } else if (role === 'AGENCY') {
      const agency = await prisma.agency.findFirst({ where: { userId }, select: { id: true } })
      if (!agency) {
        throw Object.assign(new Error('Agency profile not found'), { statusCode: 404 })
      }
      where.agencyId = agency.id
    }

    if (status) {
      where.status = status
    }

    if (search) {
      where.OR = [
        { bookingNumber: { contains: search } },
        { user: { name: { contains: search } } },
        { service: { title: { contains: search } } },
      ]
    }

    const orderBy: Prisma.BookingOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    }

    const [total, bookings] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        include: bookingIncludes,
        orderBy,
        skip,
        take: limit,
      }),
    ])

    return {
      data: bookings,
      meta: buildPaginatedMeta(total, page, limit),
    }
  }

  /**
   * Get a single booking by ID, with access control by role.
   */
  async getById(id: number, userId: number, role: string) {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        ...bookingIncludes,
        commission: {
          select: {
            id: true,
            amount: true,
            rate: true,
            status: true,
            paidAt: true,
          },
        },
        documents: {
          select: {
            id: true,
            name: true,
            fileUrl: true,
            fileType: true,
            fileSize: true,
            isRequired: true,
            uploadedAt: true,
          },
        },
      },
    })

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), { statusCode: 404 })
    }

    if (role === 'USER' && booking.userId !== userId) {
      throw Object.assign(new Error("You don't have access to this booking"), { statusCode: 403 })
    }

    if (role === 'AGENCY') {
      const agency = await prisma.agency.findFirst({ where: { userId }, select: { id: true } })
      if (!agency || booking.agencyId !== agency.id) {
        throw Object.assign(new Error("You don't have access to this booking"), { statusCode: 403 })
      }
    }

    return booking
  }

  /**
   * Update booking status with business-rule enforcement.
   *
   * Allowed transitions:
   *   PENDING  -> CONFIRMED    : AGENCY only
   *   CONFIRMED -> IN_PROGRESS : AGENCY only
   *   IN_PROGRESS -> COMPLETED : AGENCY or ADMIN
   *   CONFIRMED -> COMPLETED   : AGENCY or ADMIN
   *   PENDING  -> CANCELLED    : USER, AGENCY, ADMIN
   *   CONFIRMED -> CANCELLED   : AGENCY, ADMIN
   *   IN_PROGRESS -> CANCELLED : AGENCY, ADMIN
   *   any      -> CANCELLED    : ADMIN
   */
  async updateStatus(
    id: number,
    data: UpdateBookingStatusData,
    actorId: number,
    role: string,
  ) {
    const booking = await prisma.booking.findUnique({ where: { id } })

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), { statusCode: 404 })
    }

    const { status, cancellationReason } = data
    const current = booking.status

    // Resolve agency ID when actor is AGENCY
    let agencyId: number | null = null
    if (role === 'AGENCY') {
      const agency = await prisma.agency.findFirst({ where: { userId: actorId }, select: { id: true } })
      if (!agency) {
        throw Object.assign(new Error('Agency profile not found'), { statusCode: 404 })
      }
      agencyId = agency.id

      if (booking.agencyId !== agencyId) {
        throw Object.assign(new Error("You don't have access to this booking"), { statusCode: 403 })
      }
    }

    // ── Enforce transition rules ──────────────────────────────────────────────
    switch (status) {
      case BookingStatus.CONFIRMED:
        if (role !== 'AGENCY') {
          throw Object.assign(new Error('Only the agency can confirm a booking'), { statusCode: 403 })
        }
        if (current !== BookingStatus.PENDING) {
          throw Object.assign(
            new Error(`A booking with status ${current} can't be confirmed`),
            { statusCode: 422 },
          )
        }
        break

      case BookingStatus.IN_PROGRESS:
        if (role !== 'AGENCY') {
          throw Object.assign(new Error('Only the agency can start work on a booking'), { statusCode: 403 })
        }
        if (current !== BookingStatus.CONFIRMED) {
          throw Object.assign(
            new Error(`Work can't start on a booking with status ${current}`),
            { statusCode: 422 },
          )
        }
        break

      case BookingStatus.COMPLETED:
        if (role !== 'AGENCY' && role !== 'ADMIN') {
          throw Object.assign(new Error('Only the agency or an admin can mark a booking as completed'), { statusCode: 403 })
        }
        if (current !== BookingStatus.IN_PROGRESS && current !== BookingStatus.CONFIRMED) {
          throw Object.assign(
            new Error(`A booking with status ${current} can't be completed`),
            { statusCode: 422 },
          )
        }
        break

      case BookingStatus.CANCELLED:
        if (role === 'USER') {
          if (booking.userId !== actorId) {
            throw Object.assign(new Error("You don't have access to this booking"), { statusCode: 403 })
          }
          if (current !== BookingStatus.PENDING) {
            throw Object.assign(
              new Error('You can only cancel a booking while it is still pending'),
              { statusCode: 422 },
            )
          }
        } else if (role !== 'AGENCY' && role !== 'ADMIN') {
          throw Object.assign(new Error("You don't have permission to cancel this booking"), { statusCode: 403 })
        }
        break

      default:
        throw Object.assign(new Error(`Invalid target status: ${status}`), { statusCode: 422 })
    }

    // ── Build update payload ──────────────────────────────────────────────────
    const updateData: Prisma.BookingUpdateInput = { status }

    if (status === BookingStatus.COMPLETED) {
      updateData.completedAt = new Date()
    }

    if (status === BookingStatus.CANCELLED) {
      updateData.cancelledAt = new Date()
      if (cancellationReason) {
        updateData.cancellationReason = cancellationReason
      }
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: updateData,
      include: bookingIncludes,
    })

    return updated
  }
}

export const bookingService = new BookingService()

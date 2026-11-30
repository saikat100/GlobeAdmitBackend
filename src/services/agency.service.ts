import { prisma } from '../config/database'
import { getPaginationParams } from '../utils/pagination.util'
import { BookingStatus, PaymentStatus } from '@prisma/client'

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface AgencyListParams {
  page?: number
  limit?: number
  search?: string
  isVerified?: boolean
  city?: string
}

export interface AgencyBookingParams {
  page?: number
  limit?: number
  status?: BookingStatus
}

// ─── Agency Service ───────────────────────────────────────────────────────────

export class AgencyService {
  /**
   * Return a paginated list of active agencies.
   * Supports: full-text search on name/city, isVerified filter, city filter.
   */
  static async getAll(params: AgencyListParams) {
    const { page, limit, skip } = getPaginationParams(params as Record<string, unknown>)
    const { search, isVerified, city } = params

    const where: NonNullable<Parameters<typeof prisma.agency.findMany>[0]>['where'] = {
      isActive: true,
      deletedAt: null,
      ...(isVerified !== undefined && { isVerified }),
      ...(city && { city: { contains: city } }),
      ...(search && {
        OR: [
          { name: { contains: search } },
          { city: { contains: search } },
        ],
      }),
    }

    const [agencies, total] = await Promise.all([
      prisma.agency.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isVerified: 'desc' }, { rating: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          name: true,
          slug: true,
          logo: true,
          coverImage: true,
          description: true,
          city: true,
          country: true,
          phone: true,
          email: true,
          website: true,
          isVerified: true,
          rating: true,
          totalReviews: true,
          totalBookings: true,
          createdAt: true,
          _count: {
            select: {
              services: true,
              reviews: true,
            },
          },
        },
      }),
      prisma.agency.count({ where }),
    ])

    return { agencies, total, page, limit }
  }

  /**
   * Fetch a single agency by its slug for the public-facing detail page.
   * Includes top 6 active services and 5 most recent published reviews.
   */
  static async getBySlug(slug: string) {
    const agency = await prisma.agency.findFirst({
      where: { slug, isActive: true, deletedAt: null },
      include: {
        user: {
          select: { id: true, name: true, avatar: true, email: true },
        },
        services: {
          where: { isActive: true, deletedAt: null },
          orderBy: [{ isFeatured: 'desc' }, { rating: 'desc' }],
          take: 6,
          select: {
            id: true,
            title: true,
            slug: true,
            thumbnail: true,
            price: true,
            priceType: true,
            currency: true,
            duration: true,
            durationUnit: true,
            rating: true,
            totalReviews: true,
            totalBookings: true,
            isFeatured: true,
          },
        },
        reviews: {
          where: { isPublished: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            rating: true,
            comment: true,
            reply: true,
            createdAt: true,
            user: { select: { id: true, name: true, avatar: true } },
            service: { select: { id: true, title: true } },
          },
        },
      },
    })

    return agency
  }

  /**
   * Fetch a full agency record by its primary key (used internally or by admin).
   */
  static async getById(id: number) {
    const agency = await prisma.agency.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true, phone: true },
        },
        _count: {
          select: { services: true, reviews: true, bookings: true },
        },
      },
    })

    return agency
  }

  /**
   * Update mutable agency profile fields.
   */
  static async update(
    agencyId: number,
    data: {
      name?: string
      description?: string
      address?: string
      city?: string
      country?: string
      phone?: string
      email?: string
      website?: string
    },
  ) {
    const updated = await prisma.agency.update({
      where: { id: agencyId },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.city !== undefined && { city: data.city }),
        ...(data.country !== undefined && { country: data.country }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.website !== undefined && { website: data.website }),
      },
    })

    return updated
  }

  /**
   * Return dashboard KPIs for an agency owner.
   */
  static async getDashboard(agencyId: number) {
    const [
      totalServices,
      totalBookings,
      pendingBookings,
      revenueAggregate,
      ratingAggregate,
      recentBookings,
    ] = await Promise.all([
      prisma.service.count({ where: { agencyId, isActive: true, deletedAt: null } }),
      prisma.booking.count({ where: { agencyId } }),
      prisma.booking.count({ where: { agencyId, status: BookingStatus.PENDING } }),
      // Revenue = sum of completed payments for this agency's bookings
      prisma.payment.aggregate({
        where: {
          status: PaymentStatus.COMPLETED,
          booking: { agencyId },
        },
        _sum: { amount: true },
      }),
      // Average rating from the Agency table (pre-calculated)
      prisma.agency.findUnique({
        where: { id: agencyId },
        select: { rating: true },
      }),
      // 5 most recent bookings with service & user info
      prisma.booking.findMany({
        where: { agencyId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          service: {
            select: { id: true, title: true, thumbnail: true },
          },
          user: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          payment: {
            select: { id: true, amount: true, status: true, method: true },
          },
        },
      }),
    ])

    return {
      totalServices,
      totalBookings,
      pendingBookings,
      totalRevenue: Number(revenueAggregate._sum.amount ?? 0),
      averageRating: ratingAggregate?.rating ?? 0,
      recentBookings,
    }
  }

  /**
   * Toggle the isVerified flag on an agency.
   */
  static async verify(agencyId: number) {
    const agency = await prisma.agency.findUnique({
      where: { id: agencyId },
      select: { isVerified: true },
    })

    if (!agency) return null

    const updated = await prisma.agency.update({
      where: { id: agencyId },
      data: { isVerified: !agency.isVerified },
    })

    return updated
  }

  /**
   * Return paginated bookings belonging to an agency.
   */
  static async getBookings(agencyId: number, params: AgencyBookingParams) {
    const { page, limit, skip } = getPaginationParams(params as Record<string, unknown>)
    const { status } = params

    const where: NonNullable<Parameters<typeof prisma.booking.findMany>[0]>['where'] = {
      agencyId,
      ...(status && { status }),
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          service: {
            select: { id: true, title: true, thumbnail: true, price: true, currency: true },
          },
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true },
          },
          payment: {
            select: {
              id: true,
              amount: true,
              currency: true,
              method: true,
              status: true,
              paidAt: true,
            },
          },
        },
      }),
      prisma.booking.count({ where }),
    ])

    return { bookings, total, page, limit }
  }
}

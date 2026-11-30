import { PaymentMethod, PaymentStatus, Prisma } from '@prisma/client'
import { prisma } from '../config/database'
import { getPaginationParams, buildPaginatedMeta } from '../utils/pagination.util'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CreatePaymentData {
  method: PaymentMethod
  transactionId?: string
  metadata?: Record<string, unknown>
}

export interface GetPaymentsParams {
  page?: number
  limit?: number
  status?: PaymentStatus
  method?: PaymentMethod
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

// ─── Payment Includes ─────────────────────────────────────────────────────────

const paymentWithBooking = {
  booking: {
    select: {
      id: true,
      bookingNumber: true,
      status: true,
      scheduledDate: true,
      service: {
        select: {
          id: true,
          title: true,
          thumbnail: true,
        },
      },
      agency: {
        select: {
          id: true,
          name: true,
          logo: true,
        },
      },
    },
  },
} satisfies Prisma.PaymentInclude

// ─── Payment Service ──────────────────────────────────────────────────────────

export class PaymentService {
  /**
   * Create a payment record for an existing booking.
   * Only one payment may exist per booking (enforced by Prisma unique constraint).
   */
  async create(bookingId: number, userId: number, data: CreatePaymentData) {
    // Verify booking exists and belongs to user
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId },
      select: { id: true, totalAmount: true, currency: true, payment: true },
    })

    if (!booking) {
      throw Object.assign(new Error('Booking not found or access denied'), { statusCode: 404 })
    }

    if (booking.payment) {
      throw Object.assign(new Error('A payment already exists for this booking'), { statusCode: 409 })
    }

    const isPaid = data.transactionId != null

    const payment = await prisma.payment.create({
      data: {
        bookingId,
        userId,
        amount: booking.totalAmount,
        currency: booking.currency,
        method: data.method,
        status: isPaid ? PaymentStatus.COMPLETED : PaymentStatus.PENDING,
        transactionId: data.transactionId ?? null,
        metadata: (data.metadata as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        paidAt: isPaid ? new Date() : null,
      },
      include: paymentWithBooking,
    })

    return payment
  }

  /**
   * Retrieve the payment record for a given booking.
   */
  async getByBookingId(bookingId: number) {
    const payment = await prisma.payment.findUnique({
      where: { bookingId },
      include: paymentWithBooking,
    })

    if (!payment) {
      throw Object.assign(new Error('Payment not found for this booking'), { statusCode: 404 })
    }

    return payment
  }

  /**
   * Get paginated payment history for a specific user.
   */
  async getUserPayments(userId: number, params: GetPaymentsParams) {
    const { page, limit, skip } = getPaginationParams(params as Record<string, unknown>)
    const { status, method, sortBy = 'createdAt', sortOrder = 'desc' } = params

    const where: Prisma.PaymentWhereInput = { userId }

    if (status) where.status = status
    if (method) where.method = method

    const orderBy: Prisma.PaymentOrderByWithRelationInput = { [sortBy]: sortOrder }

    const [total, payments] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        include: paymentWithBooking,
        orderBy,
        skip,
        take: limit,
      }),
    ])

    return {
      data: payments,
      meta: buildPaginatedMeta(total, page, limit),
    }
  }
}

export const paymentService = new PaymentService()

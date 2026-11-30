import { BookingStatus, Prisma } from '@prisma/client'
import { prisma } from '../config/database'
import { getPaginationParams, buildPaginatedMeta } from '../utils/pagination.util'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CreateReviewData {
  rating: number
  comment?: string
}

export interface GetReviewsParams {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

// ─── Review Includes ──────────────────────────────────────────────────────────

const reviewWithUser = {
  user: {
    select: {
      id: true,
      name: true,
      avatar: true,
    },
  },
} satisfies Prisma.ReviewInclude

// ─── Review Service ───────────────────────────────────────────────────────────

export class ReviewService {
  /**
   * Create a review for a completed booking.
   * - Booking must be COMPLETED.
   * - Booking must belong to the user.
   * - No prior review may exist for the booking.
   * - Recalculates agency and service average rating.
   */
  async create(bookingId: number, userId: number, data: CreateReviewData) {
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId },
      select: {
        id: true,
        status: true,
        agencyId: true,
        serviceId: true,
        review: { select: { id: true } },
      },
    })

    if (!booking) {
      throw Object.assign(new Error('Booking not found or access denied'), { statusCode: 404 })
    }

    if (booking.status !== BookingStatus.COMPLETED) {
      throw Object.assign(new Error('Reviews can only be submitted for completed bookings'), {
        statusCode: 422,
      })
    }

    if (booking.review) {
      throw Object.assign(new Error('A review already exists for this booking'), { statusCode: 409 })
    }

    const review = await prisma.review.create({
      data: {
        bookingId,
        userId,
        agencyId: booking.agencyId,
        serviceId: booking.serviceId,
        rating: data.rating,
        comment: data.comment ?? null,
      },
      include: reviewWithUser,
    })

    // Recalculate agency average rating
    await this._recalcAgencyRating(booking.agencyId)

    // Recalculate service average rating
    await this._recalcServiceRating(booking.serviceId)

    return review
  }

  /**
   * Get paginated reviews for a service.
   */
  async getByService(serviceId: number, params: GetReviewsParams) {
    const { page, limit, skip } = getPaginationParams(params as Record<string, unknown>)
    const { sortBy = 'createdAt', sortOrder = 'desc' } = params

    const where: Prisma.ReviewWhereInput = { serviceId, isPublished: true }
    const orderBy: Prisma.ReviewOrderByWithRelationInput = { [sortBy]: sortOrder }

    const [total, reviews] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        include: reviewWithUser,
        orderBy,
        skip,
        take: limit,
      }),
    ])

    return {
      data: reviews,
      meta: buildPaginatedMeta(total, page, limit),
    }
  }

  /**
   * Get paginated reviews for an agency.
   */
  async getByAgency(agencyId: number, params: GetReviewsParams) {
    const { page, limit, skip } = getPaginationParams(params as Record<string, unknown>)
    const { sortBy = 'createdAt', sortOrder = 'desc' } = params

    const where: Prisma.ReviewWhereInput = { agencyId, isPublished: true }
    const orderBy: Prisma.ReviewOrderByWithRelationInput = { [sortBy]: sortOrder }

    const [total, reviews] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        include: reviewWithUser,
        orderBy,
        skip,
        take: limit,
      }),
    ])

    return {
      data: reviews,
      meta: buildPaginatedMeta(total, page, limit),
    }
  }

  /**
   * Allow an agency owner to post or update a reply to a review.
   */
  async reply(reviewId: number, agencyUserId: number, reply: string) {
    // Resolve agency from the authenticated user
    const agency = await prisma.agency.findFirst({
      where: { userId: agencyUserId },
      select: { id: true },
    })

    if (!agency) {
      throw Object.assign(new Error('Agency profile not found'), { statusCode: 404 })
    }

    const review = await prisma.review.findFirst({
      where: { id: reviewId, agencyId: agency.id },
    })

    if (!review) {
      throw Object.assign(new Error('Review not found or does not belong to your agency'), {
        statusCode: 404,
      })
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: {
        reply,
        repliedAt: new Date(),
      },
      include: reviewWithUser,
    })

    return updated
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private async _recalcAgencyRating(agencyId: number) {
    const agg = await prisma.review.aggregate({
      where: { agencyId, isPublished: true },
      _avg: { rating: true },
      _count: { id: true },
    })

    await prisma.agency.update({
      where: { id: agencyId },
      data: {
        rating: agg._avg.rating ?? 0,
        totalReviews: agg._count.id,
      },
    })
  }

  private async _recalcServiceRating(serviceId: number) {
    const agg = await prisma.review.aggregate({
      where: { serviceId, isPublished: true },
      _avg: { rating: true },
      _count: { id: true },
    })

    await prisma.service.update({
      where: { id: serviceId },
      data: {
        rating: agg._avg.rating ?? 0,
        totalReviews: agg._count.id,
      },
    })
  }
}

export const reviewService = new ReviewService()

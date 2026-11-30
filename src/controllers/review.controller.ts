import { RequestHandler } from 'express'
import { reviewService } from '../services/review.service'
import { ApiResponse } from '../utils/response.util'
import { logger } from '../utils/logger.util'

// ─── Create Review ────────────────────────────────────────────────────────────

export const createReview: RequestHandler = async (req, res): Promise<void> => {
  try {
    const bookingId = parseInt(String(req.params.bookingId), 10)
    if (isNaN(bookingId)) {
      ApiResponse.error(res, 'Invalid booking ID', 400)
      return
    }

    const userId = req.user!.id
    const review = await reviewService.create(bookingId, userId, req.body)
    ApiResponse.success(res, review, 'Review submitted successfully', 201)
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('createReview error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Get Reviews By Service ───────────────────────────────────────────────────

export const getReviewsByService: RequestHandler = async (req, res): Promise<void> => {
  try {
    const serviceId = parseInt(String(req.params.serviceId), 10)
    if (isNaN(serviceId)) {
      ApiResponse.error(res, 'Invalid service ID', 400)
      return
    }

    const params = {
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      sortBy: req.query.sortBy as string | undefined,
      sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
    }

    const result = await reviewService.getByService(serviceId, params)

    res.status(200).json({
      success: true,
      message: 'Reviews retrieved successfully',
      data: result.data,
      meta: result.meta,
    })
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('getReviewsByService error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Get Reviews By Agency ────────────────────────────────────────────────────

export const getReviewsByAgency: RequestHandler = async (req, res): Promise<void> => {
  try {
    const agencyId = parseInt(String(req.params.agencyId), 10)
    if (isNaN(agencyId)) {
      ApiResponse.error(res, 'Invalid agency ID', 400)
      return
    }

    const params = {
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      sortBy: req.query.sortBy as string | undefined,
      sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
    }

    const result = await reviewService.getByAgency(agencyId, params)

    res.status(200).json({
      success: true,
      message: 'Reviews retrieved successfully',
      data: result.data,
      meta: result.meta,
    })
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('getReviewsByAgency error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Reply To Review ──────────────────────────────────────────────────────────

export const replyToReview: RequestHandler = async (req, res): Promise<void> => {
  try {
    const reviewId = parseInt(String(req.params.reviewId), 10)
    if (isNaN(reviewId)) {
      ApiResponse.error(res, 'Invalid review ID', 400)
      return
    }

    const agencyUserId = req.user!.id
    const { reply } = req.body as { reply: string }
    const updated = await reviewService.reply(reviewId, agencyUserId, reply)
    ApiResponse.success(res, updated, 'Reply posted successfully')
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('replyToReview error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

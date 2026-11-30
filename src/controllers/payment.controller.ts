import { RequestHandler } from 'express'
import { PaymentMethod, PaymentStatus } from '@prisma/client'
import { paymentService } from '../services/payment.service'
import { ApiResponse } from '../utils/response.util'
import { logger } from '../utils/logger.util'

// ─── Create Payment ───────────────────────────────────────────────────────────

export const createPayment: RequestHandler = async (req, res): Promise<void> => {
  try {
    const bookingId = parseInt(String(req.params.bookingId), 10)
    if (isNaN(bookingId)) {
      ApiResponse.error(res, 'Invalid booking ID', 400)
      return
    }

    const userId = req.user!.id
    const payment = await paymentService.create(bookingId, userId, req.body)
    ApiResponse.success(res, payment, 'Payment created successfully', 201)
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('createPayment error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Get Payment By Booking ───────────────────────────────────────────────────

export const getPaymentByBooking: RequestHandler = async (req, res): Promise<void> => {
  try {
    const bookingId = parseInt(String(req.params.bookingId), 10)
    if (isNaN(bookingId)) {
      ApiResponse.error(res, 'Invalid booking ID', 400)
      return
    }

    const payment = await paymentService.getByBookingId(bookingId)
    ApiResponse.success(res, payment, 'Payment retrieved successfully')
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('getPaymentByBooking error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Get My Payments ──────────────────────────────────────────────────────────

export const getMyPayments: RequestHandler = async (req, res): Promise<void> => {
  try {
    const userId = req.user!.id
    const params = {
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      status: req.query.status as PaymentStatus | undefined,
      method: req.query.method as PaymentMethod | undefined,
      sortBy: req.query.sortBy as string | undefined,
      sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
    }

    const result = await paymentService.getUserPayments(userId, params)

    res.status(200).json({
      success: true,
      message: 'Payments retrieved successfully',
      data: result.data,
      meta: result.meta,
    })
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('getMyPayments error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

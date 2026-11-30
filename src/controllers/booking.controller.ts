import { RequestHandler } from 'express'
import { BookingStatus } from '../types'
import { bookingService } from '../services/booking.service'
import { ApiResponse } from '../utils/response.util'
import { logger } from '../utils/logger.util'

// ─── Create Booking ───────────────────────────────────────────────────────────

export const createBooking: RequestHandler = async (req, res): Promise<void> => {
  try {
    const userId = req.user!.id
    const booking = await bookingService.create(userId, req.body)
    ApiResponse.success(res, booking, 'Booking created successfully', 201)
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('createBooking error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Get All Bookings ─────────────────────────────────────────────────────────

export const getAllBookings: RequestHandler = async (req, res): Promise<void> => {
  try {
    const userId = req.user!.id
    const role = req.user!.role
    const params = {
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      status: req.query.status as BookingStatus | undefined,
      search: req.query.search as string | undefined,
      sortBy: req.query.sortBy as string | undefined,
      sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
    }

    const result = await bookingService.getAll(params, role, userId)

    res.status(200).json({
      success: true,
      message: 'Bookings retrieved successfully',
      data: result.data,
      meta: result.meta,
    })
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('getAllBookings error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Get Booking By ID ────────────────────────────────────────────────────────

export const getBookingById: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid booking ID', 400)
      return
    }

    const userId = req.user!.id
    const role = req.user!.role
    const booking = await bookingService.getById(id, userId, role)
    ApiResponse.success(res, booking, 'Booking retrieved successfully')
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('getBookingById error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Update Booking Status ────────────────────────────────────────────────────

export const updateBookingStatus: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid booking ID', 400)
      return
    }

    const actorId = req.user!.id
    const role = req.user!.role
    const booking = await bookingService.updateStatus(id, req.body, actorId, role)
    ApiResponse.success(res, booking, 'Booking status updated successfully')
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('updateBookingStatus error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

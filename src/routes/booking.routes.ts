import { Router } from 'express'
import {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBookingStatus,
} from '../controllers/booking.controller'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import { validate } from '../middleware/validate.middleware'
import { createBookingSchema, updateStatusSchema } from '../validators/booking.validator'

const router = Router()

// All booking routes require authentication
router.use(authenticateToken)

// ── Create a booking (USER only) ──────────────────────────────────────────────
router.post(
  '/',
  requireRole('USER'),
  validate(createBookingSchema),
  createBooking,
)

// ── List bookings (USER sees own, AGENCY sees theirs, ADMIN sees all) ─────────
router.get(
  '/',
  requireRole('USER', 'AGENCY', 'ADMIN'),
  getAllBookings,
)

// ── Get single booking ────────────────────────────────────────────────────────
router.get(
  '/:id',
  requireRole('USER', 'AGENCY', 'ADMIN'),
  getBookingById,
)

// ── Update booking status ─────────────────────────────────────────────────────
router.patch(
  '/:id/status',
  requireRole('USER', 'AGENCY', 'ADMIN'),
  validate(updateStatusSchema),
  updateBookingStatus,
)

export default router

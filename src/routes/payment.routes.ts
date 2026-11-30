import { Router } from 'express'
import {
  createPayment,
  getPaymentByBooking,
  getMyPayments,
} from '../controllers/payment.controller'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import { validate } from '../middleware/validate.middleware'
import { createPaymentSchema } from '../validators/payment.validator'

const router = Router()

// All payment routes require authentication
router.use(authenticateToken)

// ── Get current user's payment history ───────────────────────────────────────
router.get('/my', requireRole('USER'), getMyPayments)

// ── Create payment for a booking ─────────────────────────────────────────────
router.post(
  '/bookings/:bookingId',
  requireRole('USER'),
  validate(createPaymentSchema),
  createPayment,
)

// ── Get payment for a booking ─────────────────────────────────────────────────
router.get(
  '/bookings/:bookingId',
  requireRole('USER', 'AGENCY', 'ADMIN'),
  getPaymentByBooking,
)

export default router

import { Router } from 'express'
import {
  createReview,
  getReviewsByService,
  getReviewsByAgency,
  replyToReview,
} from '../controllers/review.controller'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import { validate } from '../middleware/validate.middleware'
import { createReviewSchema, replySchema } from '../validators/review.validator'

const router = Router()

// ── Public: list reviews for a service ───────────────────────────────────────
router.get('/services/:serviceId', getReviewsByService)

// ── Public: list reviews for an agency ───────────────────────────────────────
router.get('/agencies/:agencyId', getReviewsByAgency)

// ── Authenticated routes ──────────────────────────────────────────────────────
router.use(authenticateToken)

// ── USER creates a review for their completed booking ─────────────────────────
router.post(
  '/bookings/:bookingId',
  requireRole('USER'),
  validate(createReviewSchema),
  createReview,
)

// ── AGENCY replies to a review ────────────────────────────────────────────────
router.patch(
  '/:reviewId/reply',
  requireRole('AGENCY'),
  validate(replySchema),
  replyToReview,
)

export default router

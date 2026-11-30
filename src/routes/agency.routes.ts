import { Router } from 'express'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import { validate } from '../middleware/validate.middleware'
import { updateAgencySchema } from '../validators/agency.validator'
import {
  getAllAgencies,
  getAgencyBySlug,
  updateAgency,
  getAgencyDashboard,
  getAgencyBookings,
  verifyAgency,
} from '../controllers/agency.controller'

// ─── Router ───────────────────────────────────────────────────────────────────

const router = Router()

// ── Public routes ─────────────────────────────────────────────────────────────

/**
 * GET /agencies          – paginated agency listing with filters
 * GET /agencies/:slug    – single agency detail page
 */
router.get('/', getAllAgencies)

// ── Agency-only routes ────────────────────────────────────────────────────────
// NOTE: /dashboard and /bookings must be defined BEFORE /:slug to avoid the
//       literal strings "dashboard" and "bookings" being matched as a slug.

/**
 * GET /agencies/dashboard  – KPI stats for the authenticated agency
 * GET /agencies/bookings   – paginated bookings for the authenticated agency
 */
router.get(
  '/dashboard',
  authenticateToken,
  requireRole('AGENCY'),
  getAgencyDashboard,
)

router.get(
  '/bookings',
  authenticateToken,
  requireRole('AGENCY'),
  getAgencyBookings,
)

// ── Slug-based public detail ──────────────────────────────────────────────────

router.get('/:slug', getAgencyBySlug)

// ── Agency profile update ─────────────────────────────────────────────────────

/**
 * PUT /agencies/:id   – update own agency profile (AGENCY role, must own it)
 */
router.put(
  '/:id',
  authenticateToken,
  requireRole('AGENCY'),
  validate(updateAgencySchema),
  updateAgency,
)

// ── Admin-only routes ─────────────────────────────────────────────────────────

/**
 * POST /agencies/:id/verify  – toggle isVerified (ADMIN only)
 */
router.post(
  '/:id/verify',
  authenticateToken,
  requireRole('ADMIN'),
  verifyAgency,
)

export default router

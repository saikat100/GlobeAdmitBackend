import { Router } from 'express'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import {
  getActiveBanners,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
} from '../controllers/banner.controller'

// ─── Banner Router ─────────────────────────────────────────────────────────────

const router = Router()

const adminGuard = [authenticateToken, requireRole('ADMIN')]

// ── Public routes ──────────────────────────────────────────────────────────────

/**
 * GET /api/banners/active
 * Active banners (optionally filtered by position).
 * Query: position (HOME_HERO | HOME_MID | SERVICES_TOP)
 * NOTE: Must be declared before /:id to avoid route shadowing.
 */
router.get('/active', getActiveBanners)

// ── Admin routes ───────────────────────────────────────────────────────────────

/**
 * GET /api/banners
 * All banners (admin, paginated).
 * Query: page, limit, position, isActive
 */
router.get('/', ...adminGuard, getAllBanners)

/**
 * POST /api/banners
 * Create a banner.
 * Body: { title, image, subtitle?, link?, position?, isActive?, sortOrder?, startsAt?, endsAt? }
 */
router.post('/', ...adminGuard, createBanner)

/**
 * PATCH /api/banners/:id
 * Update a banner.
 */
router.patch('/:id', ...adminGuard, updateBanner)

/**
 * DELETE /api/banners/:id
 * Delete a banner.
 */
router.delete('/:id', ...adminGuard, deleteBanner)

export default router

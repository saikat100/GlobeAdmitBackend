import { Router } from 'express'
import {
  getAllServices,
  getFeaturedServices,
  getServiceById,
  getServiceBySlug,
  createService,
  updateService,
  deleteService,
  toggleFeaturedService,
  toggleActiveService,
} from '../controllers/service.controller'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import { validate } from '../middleware/validate.middleware'
import { createServiceSchema, updateServiceSchema } from '../validators/service.validator'

const router = Router()

// ─── Public Routes ─────────────────────────────────────────────────────────────

// GET /api/services
router.get('/', getAllServices)

// GET /api/services/featured  (must appear before /:id to avoid capture)
router.get('/featured', getFeaturedServices)

// GET /api/services/slug/:slug
router.get('/slug/:slug', getServiceBySlug)

// GET /api/services/:id
router.get('/:id', getServiceById)

// ─── Agency-Protected Routes ───────────────────────────────────────────────────

// POST /api/services
router.post(
  '/',
  authenticateToken,
  requireRole('AGENCY'),
  validate(createServiceSchema),
  createService,
)

// PATCH /api/services/:id
router.patch(
  '/:id',
  authenticateToken,
  requireRole('AGENCY'),
  validate(updateServiceSchema),
  updateService,
)

// ─── Agency or Admin Routes ────────────────────────────────────────────────────

// DELETE /api/services/:id  (agency deletes own; admin deletes any)
router.delete(
  '/:id',
  authenticateToken,
  requireRole('AGENCY', 'ADMIN'),
  deleteService,
)

// ─── Admin-Only Routes ─────────────────────────────────────────────────────────

// PATCH /api/services/:id/featured
router.patch(
  '/:id/featured',
  authenticateToken,
  requireRole('ADMIN'),
  toggleFeaturedService,
)

// PATCH /api/services/:id/active
router.patch(
  '/:id/active',
  authenticateToken,
  requireRole('ADMIN'),
  toggleActiveService,
)

export default router

import { Router } from 'express'
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import { validate } from '../middleware/validate.middleware'
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator'

const router = Router()

// ─── Public Routes ─────────────────────────────────────────────────────────────

// GET /api/categories
router.get('/', getAllCategories)

// GET /api/categories/:id
router.get('/:id', getCategoryById)

// ─── Admin-Protected Routes ────────────────────────────────────────────────────

// POST /api/categories
router.post(
  '/',
  authenticateToken,
  requireRole('ADMIN'),
  validate(createCategorySchema),
  createCategory,
)

// PATCH /api/categories/:id
router.patch(
  '/:id',
  authenticateToken,
  requireRole('ADMIN'),
  validate(updateCategorySchema),
  updateCategory,
)

// DELETE /api/categories/:id
router.delete(
  '/:id',
  authenticateToken,
  requireRole('ADMIN'),
  deleteCategory,
)

export default router

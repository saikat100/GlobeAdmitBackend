import { Router } from 'express'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import { validate } from '../middleware/validate.middleware'
import { createBlogSchema, updateBlogSchema } from '../validators/blog.validator'
import {
  getBlogs,
  getBlogBySlug,
  getAdminBlogs,
  createBlog,
  updateBlog,
  deleteBlog,
} from '../controllers/blog.controller'

// ─── Blog Router ───────────────────────────────────────────────────────────────

const router = Router()

const adminGuard = [authenticateToken, requireRole('ADMIN')]

// ── Public routes ──────────────────────────────────────────────────────────────

/**
 * GET /api/blogs
 * Paginated published blogs.
 * Query: page, limit, search
 */
router.get('/', getBlogs)

/**
 * GET /api/blogs/admin/all
 * Admin: all blogs regardless of status.
 * NOTE: Must be declared BEFORE /:slug to avoid shadowing.
 * Query: page, limit, search, status
 */
router.get('/admin/all', ...adminGuard, getAdminBlogs)

/**
 * GET /api/blogs/:slug
 * Single published blog by slug.
 */
router.get('/:slug', getBlogBySlug)

// ── Admin routes ───────────────────────────────────────────────────────────────

/**
 * POST /api/blogs
 * Create a blog post.
 * Body: { title, content, excerpt?, thumbnail?, status? }
 */
router.post('/', ...adminGuard, validate(createBlogSchema), createBlog)

/**
 * PATCH /api/blogs/:id
 * Update a blog post.
 */
router.patch('/:id', ...adminGuard, validate(updateBlogSchema), updateBlog)

/**
 * DELETE /api/blogs/:id
 * Soft-delete a blog post.
 */
router.delete('/:id', ...adminGuard, deleteBlog)

export default router

import { Router } from 'express'
import { authenticateToken } from '../middleware/auth.middleware'
import { requireRole } from '../middleware/role.middleware'
import {
  getDashboard,
  getUsers,
  getAgencies,
  getServices,
  getBookings,
  updateUserStatus,
  getCommissions,
} from '../controllers/admin.controller'

// ─── Admin Router ──────────────────────────────────────────────────────────────

const router = Router()

// Every admin route requires a valid JWT with the ADMIN role.
const adminGuard = [authenticateToken, requireRole('ADMIN')]

/**
 * GET /api/admin/dashboard
 * Aggregated platform statistics.
 */
router.get('/dashboard', ...adminGuard, getDashboard)

/**
 * GET /api/admin/users
 * Paginated list of users.
 * Query: page, limit, search, role, isActive
 */
router.get('/users', ...adminGuard, getUsers)

/**
 * GET /api/admin/services
 * Paginated list of services.
 * Query: page, limit, search, categoryId
 */
router.get('/services', ...adminGuard, getServices)

/**
 * GET /api/admin/bookings
 * Paginated list of bookings.
 * Query: page, limit, status, dateFrom, dateTo
 */
router.get('/bookings', ...adminGuard, getBookings)

/**
 * PATCH /api/admin/users/:id/status
 * Toggle a user's active status.
 * Body: { isActive: boolean }
 */
router.patch('/users/:id/status', ...adminGuard, updateUserStatus)

/**
 * GET /api/admin/agencies
 * Paginated list of agencies.
 * Query: page, limit, search, isVerified, isActive
 */
router.get('/agencies', ...adminGuard, getAgencies)

/**
 * GET /api/admin/commissions
 * Paginated list of commissions.
 * Query: page, limit, status, agencyId
 */
router.get('/commissions', ...adminGuard, getCommissions)

export default router

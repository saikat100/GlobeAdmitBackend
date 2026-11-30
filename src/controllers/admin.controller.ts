import { RequestHandler } from 'express'
import { AdminService } from '../services/admin.service'
import { ApiResponse } from '../utils/response.util'

// ─── Admin Controller ──────────────────────────────────────────────────────────

/**
 * GET /admin/dashboard
 * Returns aggregated platform statistics.
 */
export const getDashboard: RequestHandler = async (_req, res): Promise<void> => {
  try {
    const data = await AdminService.getDashboard()
    ApiResponse.success(res, data, 'Dashboard data retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve dashboard data', 500, error)
  }
}

/**
 * GET /admin/users
 * Paginated list of all users.
 */
export const getUsers: RequestHandler = async (req, res): Promise<void> => {
  try {
    const result = await AdminService.getUsers(req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.users,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Users retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve users', 500, error)
  }
}

/**
 * GET /admin/agencies
 * Paginated list of all agencies.
 */
export const getAgencies: RequestHandler = async (req, res): Promise<void> => {
  try {
    const result = await AdminService.getAgencies(req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.agencies,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Agencies retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve agencies', 500, error)
  }
}

/**
 * GET /admin/services
 * Paginated list of all services.
 */
export const getServices: RequestHandler = async (req, res): Promise<void> => {
  try {
    const result = await AdminService.getServices(req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.services,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Services retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve services', 500, error)
  }
}

/**
 * GET /admin/bookings
 * Paginated list of all bookings.
 */
export const getBookings: RequestHandler = async (req, res): Promise<void> => {
  try {
    const result = await AdminService.getBookings(req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.bookings,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Bookings retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve bookings', 500, error)
  }
}

/**
 * PATCH /admin/users/:id/status
 * Toggle a user's active status.
 * Body: { isActive: boolean }
 */
export const updateUserStatus: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id as string, 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid user ID', 400)
      return
    }

    const { isActive } = req.body as { isActive: boolean }
    if (typeof isActive !== 'boolean') {
      ApiResponse.error(res, 'isActive must be a boolean', 422)
      return
    }

    const user = await AdminService.updateUserStatus(id, isActive)
    ApiResponse.success(res, user, `User ${isActive ? 'activated' : 'deactivated'} successfully`)
  } catch (error) {
    if (error instanceof Error && error.message === 'User not found') {
      ApiResponse.error(res, 'User not found', 404)
      return
    }
    ApiResponse.error(res, 'Failed to update user status', 500, error)
  }
}

/**
 * GET /admin/commissions
 * Paginated list of all commissions.
 */
export const getCommissions: RequestHandler = async (req, res): Promise<void> => {
  try {
    const result = await AdminService.getCommissions(req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.commissions,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Commissions retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve commissions', 500, error)
  }
}

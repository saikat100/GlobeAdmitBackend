import { RequestHandler } from 'express'
import { UserService } from '../services/user.service'
import { ApiResponse } from '../utils/response.util'

// ─── User Controller ──────────────────────────────────────────────────────────

/**
 * GET /users/profile
 * Returns the authenticated user's profile with linked agency data.
 */
export const getProfile: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const userId = req.user!.id
    const user = await UserService.getProfile(userId)

    if (!user) {
      ApiResponse.error(res, 'User not found', 404)
      return
    }

    ApiResponse.success(res, user, 'Profile retrieved successfully')
  } catch (err) {
    next(err)
  }
}

/**
 * PUT /users/profile
 * Updates name and/or phone for the authenticated user.
 */
export const updateProfile: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const userId = req.user!.id
    const { name, phone } = req.body as { name?: string; phone?: string }

    const updated = await UserService.updateProfile(userId, { name, phone })

    ApiResponse.success(res, updated, 'Profile updated successfully')
  } catch (err) {
    next(err)
  }
}

/**
 * GET /users/dashboard
 * Returns aggregated booking statistics for the authenticated user.
 */
export const getDashboard: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const userId = req.user!.id
    const stats = await UserService.getDashboardStats(userId)

    ApiResponse.success(res, stats, 'Dashboard statistics retrieved successfully')
  } catch (err) {
    next(err)
  }
}

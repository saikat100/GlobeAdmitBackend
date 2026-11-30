import { RequestHandler } from 'express'
import { notificationService } from '../services/notification.service'
import { ApiResponse } from '../utils/response.util'
import { logger } from '../utils/logger.util'

// ─── Get My Notifications ─────────────────────────────────────────────────────

export const getMyNotifications: RequestHandler = async (req, res): Promise<void> => {
  try {
    const userId = req.user!.id
    const params = {
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      isRead:
        req.query.isRead !== undefined
          ? req.query.isRead === 'true'
          : undefined,
      sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
    }

    const result = await notificationService.getForUser(userId, params)

    res.status(200).json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: result.data,
      meta: result.meta,
    })
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('getMyNotifications error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Get Unread Count ─────────────────────────────────────────────────────────

export const getUnreadCount: RequestHandler = async (req, res): Promise<void> => {
  try {
    const userId = req.user!.id
    const result = await notificationService.getUnreadCount(userId)
    ApiResponse.success(res, result, 'Unread count retrieved successfully')
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('getUnreadCount error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Mark Single Notification Read ───────────────────────────────────────────

export const markNotificationRead: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid notification ID', 400)
      return
    }

    const userId = req.user!.id
    const notification = await notificationService.markRead(id, userId)
    ApiResponse.success(res, notification, 'Notification marked as read')
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('markNotificationRead error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

// ─── Mark All Notifications Read ─────────────────────────────────────────────

export const markAllNotificationsRead: RequestHandler = async (req, res): Promise<void> => {
  try {
    const userId = req.user!.id
    const result = await notificationService.markAllRead(userId)
    ApiResponse.success(res, result, 'All notifications marked as read')
  } catch (err: unknown) {
    const error = err as Error & { statusCode?: number }
    logger.error('markAllNotificationsRead error', { error: error.message })
    ApiResponse.error(res, error.message, error.statusCode ?? 500)
  }
}

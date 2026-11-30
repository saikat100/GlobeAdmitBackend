import { Router } from 'express'
import {
  getMyNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../controllers/notification.controller'
import { authenticateToken } from '../middleware/auth.middleware'

const router = Router()

// All notification routes require authentication
router.use(authenticateToken)

// ── Get current user's notifications ─────────────────────────────────────────
router.get('/', getMyNotifications)

// ── Get unread notifications count ───────────────────────────────────────────
router.get('/unread-count', getUnreadCount)

// ── Mark all notifications as read ───────────────────────────────────────────
router.patch('/read-all', markAllNotificationsRead)

// ── Mark a single notification as read ───────────────────────────────────────
router.patch('/:id/read', markNotificationRead)

export default router

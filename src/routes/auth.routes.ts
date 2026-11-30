import { Router } from 'express'
import { authenticateToken } from '../middleware/auth.middleware'
import { authLimiter } from '../middleware/rateLimiter.middleware'
import { validate } from '../middleware/validate.middleware'
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/auth.validator'
import {
  register,
  login,
  refresh,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
} from '../controllers/auth.controller'

const router = Router()

// POST /api/auth/register
router.post('/register', authLimiter, validate(registerSchema), register)

// POST /api/auth/login
router.post('/login', authLimiter, validate(loginSchema), login)

// POST /api/auth/refresh
router.post('/refresh', refresh)

// POST /api/auth/forgot-password
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), forgotPassword)

// POST /api/auth/reset-password
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword)

// POST /api/auth/logout
router.post('/logout', authenticateToken, logout)

// GET /api/auth/me
router.get('/me', authenticateToken, getMe)

export default router

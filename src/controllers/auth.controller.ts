import { RequestHandler } from 'express'
import { authService } from '../services/auth.service'
import { ApiResponse } from '../utils/response.util'
import { AuthError } from '../utils/jwt.util'
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/auth.validator'

// ─── Register ─────────────────────────────────────────────────────────────────

export const register: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'root',
        message: issue.message,
      }))
      res.status(422).json({ success: false, message: 'Validation failed', errors })
      return
    }

    const { user, accessToken, refreshToken } = await authService.register(parsed.data)
    ApiResponse.success(res, { user, accessToken, refreshToken }, 'Account created successfully', 201)
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.statusCode).json({ success: false, message: err.message })
      return
    }
    next(err)
  }
}

// ─── Login ────────────────────────────────────────────────────────────────────

export const login: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'root',
        message: issue.message,
      }))
      res.status(422).json({ success: false, message: 'Validation failed', errors })
      return
    }

    const result = await authService.login(parsed.data.email, parsed.data.password)
    ApiResponse.success(
      res,
      {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      'Logged in successfully',
    )
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.statusCode).json({ success: false, message: err.message })
      return
    }
    next(err)
  }
}

// ─── Refresh Token ────────────────────────────────────────────────────────────

export const refresh: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const token: unknown = req.body?.refreshToken
    if (typeof token !== 'string' || !token.trim()) {
      res.status(400).json({ success: false, message: 'refreshToken is required' })
      return
    }

    const result = await authService.refreshToken(token.trim())
    ApiResponse.success(res, result, 'Token refreshed successfully')
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.statusCode).json({ success: false, message: err.message })
      return
    }
    next(err)
  }
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export const logout: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const userId = req.user?.id
    if (userId === undefined) {
      res.status(401).json({ success: false, message: 'Unauthorized' })
      return
    }

    await authService.logout(userId)
    ApiResponse.success(res, null, 'Logged out successfully')
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.statusCode).json({ success: false, message: err.message })
      return
    }
    next(err)
  }
}

// ─── Forgot Password ──────────────────────────────────────────────────────────

export const forgotPassword: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'root',
        message: issue.message,
      }))
      res.status(422).json({ success: false, message: 'Validation failed', errors })
      return
    }

    await authService.forgotPassword(parsed.data.email)
    // Always the same response, regardless of whether the email exists —
    // prevents leaking which addresses have an account.
    ApiResponse.success(res, null, 'If an account with that email exists, a reset link has been sent.')
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.statusCode).json({ success: false, message: err.message })
      return
    }
    next(err)
  }
}

// ─── Reset Password ───────────────────────────────────────────────────────────

export const resetPassword: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'root',
        message: issue.message,
      }))
      res.status(422).json({ success: false, message: 'Validation failed', errors })
      return
    }

    await authService.resetPassword(parsed.data.token, parsed.data.password)
    ApiResponse.success(res, null, 'Password reset successfully. You can now log in.')
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.statusCode).json({ success: false, message: err.message })
      return
    }
    next(err)
  }
}

// ─── Get Me ───────────────────────────────────────────────────────────────────

export const getMe: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const userId = req.user?.id
    if (userId === undefined) {
      res.status(401).json({ success: false, message: 'Unauthorized' })
      return
    }

    const user = await authService.getMe(userId)
    ApiResponse.success(res, { user }, 'Profile retrieved successfully')
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.statusCode).json({ success: false, message: err.message })
      return
    }
    next(err)
  }
}

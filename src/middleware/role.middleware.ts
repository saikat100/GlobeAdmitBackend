import { RequestHandler } from 'express'

// ─── Require Role ──────────────────────────────────────────────────────────────

/**
 * Returns middleware that restricts access to users whose `role` is included
 * in the provided `roles` list.
 *
 * Must be used AFTER `authenticateToken` so that `req.user` is already set.
 *
 * @param roles - One or more role strings that are permitted to proceed.
 */
export const requireRole = (...roles: string[]): RequestHandler => {
  return (req, res, next): void => {
    if (!req.user) {
      res.status(403).json({
        success: false,
        message: 'Please log in to continue.',
      })
      return
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "Your account type doesn't have permission to do this.",
      })
      return
    }

    next()
  }
}

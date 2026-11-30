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
        message: 'Access denied. Authentication required before role check.',
      })
      return
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}`,
      })
      return
    }

    next()
  }
}

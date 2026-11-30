import { RequestHandler } from 'express'

// ─── Not Found Middleware ──────────────────────────────────────────────────────

/**
 * Catch-all handler for routes that do not exist.
 * Must be registered AFTER all route definitions.
 * Returns HTTP 404 with a descriptive JSON body.
 */
export const notFoundMiddleware: RequestHandler = (req, res): void => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`,
  })
}

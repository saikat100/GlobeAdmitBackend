import { RequestHandler } from 'express'
import { verifyAccessToken } from '../utils/jwt.util'

// ─── Authenticate Token ────────────────────────────────────────────────────────

/**
 * Extracts and verifies the Bearer JWT from the Authorization header.
 * On success, attaches the decoded payload to `req.user`.
 * Returns 401 if the header is missing or malformed.
 * Returns 403 if the token is invalid or expired.
 */
export const authenticateToken: RequestHandler = (req, res, next): void => {
  const authHeader = req.headers['authorization']

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Authorization header missing or malformed. Expected: Bearer <token>',
    })
    return
  }

  const token = authHeader.slice(7).trim()

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Bearer token is empty',
    })
    return
  }

  try {
    const payload = verifyAccessToken(token)
    req.user = payload
    next()
  } catch {
    res.status(403).json({
      success: false,
      message: 'Token is invalid or has expired',
    })
  }
}

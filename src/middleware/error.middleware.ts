import { ErrorRequestHandler } from 'express'
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken'
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library'
import { ZodError } from 'zod'
import { logger } from '../utils/logger.util'
import { ApiResponse } from '../utils/response.util'

// ─── Error Middleware ──────────────────────────────────────────────────────────

/**
 * Centralised Express error-handling middleware.
 *
 * Must be registered LAST in the middleware chain (after all routes).
 * Always logs via winston and responds in the `ApiResponse.error` shape.
 *
 * Handled cases:
 *  - Prisma P2002  → 409 Conflict (unique constraint violation)
 *  - Prisma P2025  → 404 Not Found (record not found)
 *  - JsonWebTokenError → 401 Unauthorized
 *  - TokenExpiredError → 401 Unauthorized
 *  - ZodError      → 422 Unprocessable Entity
 *  - Everything else → 500 Internal Server Error
 */
export const errorMiddleware: ErrorRequestHandler = (err, req, res, _next): void => {
  // ── Prisma unique-constraint violation ──────────────────────────────────────
  if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
    const fields = (err.meta?.target as string[] | undefined)?.join(', ') ?? 'unknown field'
    logger.error(`[P2002] Unique constraint violation on field(s): ${fields}`, {
      path: req.path,
      method: req.method,
      code: err.code,
    })
    ApiResponse.error(res, `A record with that ${fields} already exists.`, 409)
    return
  }

  // ── Prisma record-not-found ──────────────────────────────────────────────────
  if (err instanceof PrismaClientKnownRequestError && err.code === 'P2025') {
    const cause = (err.meta?.cause as string | undefined) ?? 'Record not found'
    logger.error(`[P2025] Record not found: ${cause}`, {
      path: req.path,
      method: req.method,
      code: err.code,
    })
    ApiResponse.error(res, cause, 404)
    return
  }

  // ── JWT: token expired ───────────────────────────────────────────────────────
  if (err instanceof TokenExpiredError) {
    logger.error(`[TokenExpiredError] ${err.message}`, {
      path: req.path,
      method: req.method,
      expiredAt: err.expiredAt,
    })
    ApiResponse.error(res, 'Your session has expired. Please log in again.', 401)
    return
  }

  // ── JWT: invalid token ───────────────────────────────────────────────────────
  if (err instanceof JsonWebTokenError) {
    logger.error(`[JsonWebTokenError] ${err.message}`, {
      path: req.path,
      method: req.method,
    })
    ApiResponse.error(res, 'Your session is no longer valid. Please log in again.', 401)
    return
  }

  // ── Zod validation error ─────────────────────────────────────────────────────
  if (err instanceof ZodError) {
    const validationErrors = err.issues.map((issue: { path: PropertyKey[]; message: string }) => ({
      field: issue.path.join('.') || 'root',
      message: issue.message,
    }))
    logger.error('[ZodError] Validation failed', {
      path: req.path,
      method: req.method,
      errors: validationErrors,
    })
    ApiResponse.error(res, 'Validation failed', 422, validationErrors)
    return
  }

  // ── Default: internal server error ──────────────────────────────────────────
  const statusCode: number =
    typeof (err as { statusCode?: unknown }).statusCode === 'number'
      ? (err as { statusCode: number }).statusCode
      : typeof (err as { status?: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500

  const message: string =
    statusCode < 500 && err instanceof Error
      ? err.message
      : 'An unexpected error occurred. Please try again later.'

  logger.error(`[${statusCode}] ${(err as Error)?.message ?? 'Unknown error'}`, {
    path: req.path,
    method: req.method,
    stack: (err as Error)?.stack,
  })

  ApiResponse.error(res, message, statusCode)
}

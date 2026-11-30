import { RequestHandler } from 'express'
import { ZodType, ZodError } from 'zod'

// ─── Validation Source ─────────────────────────────────────────────────────────

type ValidationSource = 'body' | 'query' | 'params'

// ─── Validate Middleware ───────────────────────────────────────────────────────

/**
 * Returns Express middleware that validates `req[source]` against the provided
 * Zod schema. On success, replaces `req[source]` with the parsed (coerced)
 * data so downstream handlers receive typed, safe values.
 *
 * On failure returns HTTP 422 with an array of `{ field, message }` objects.
 *
 * @param schema - A Zod schema to parse against.
 * @param source - Which part of the request to validate (default: 'body').
 */
export const validate = (
  schema: ZodType,
  source: ValidationSource = 'body',
): RequestHandler => {
  return (req, res, next): void => {
    const result = schema.safeParse(req[source])

    if (!result.success) {
      const errors = (result.error as ZodError).issues.map((issue: { path: PropertyKey[]; message: string }) => ({
        field: issue.path.join('.') || 'root',
        message: issue.message,
      }))

      res.status(422).json({
        success: false,
        message: 'Validation failed',
        errors,
      })
      return
    }

    // Replace the raw input with the parsed/coerced data
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(req as any)[source] = result.data

    next()
  }
}

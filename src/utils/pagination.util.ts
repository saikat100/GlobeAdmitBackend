const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10
const MAX_LIMIT = 100

export interface PaginationResult {
  page: number
  limit: number
  skip: number
}

export interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

/**
 * Parse and sanitise pagination query parameters.
 * Ensures page >= 1 and 1 <= limit <= MAX_LIMIT.
 */
export const getPaginationParams = (query: Record<string, unknown>): PaginationResult => {
  let page = parseInt(String(query.page ?? DEFAULT_PAGE), 10)
  let limit = parseInt(String(query.limit ?? DEFAULT_LIMIT), 10)

  if (isNaN(page) || page < 1) page = DEFAULT_PAGE
  if (isNaN(limit) || limit < 1) limit = DEFAULT_LIMIT
  if (limit > MAX_LIMIT) limit = MAX_LIMIT

  const skip = (page - 1) * limit

  return { page, limit, skip }
}

/**
 * Build a standard pagination meta object for API responses.
 */
export const buildPaginatedMeta = (
  total: number,
  page: number,
  limit: number,
): PaginationMeta => {
  const totalPages = Math.ceil(total / limit)

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  }
}

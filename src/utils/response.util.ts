import { Response } from 'express'

export class ApiResponse {
  /**
   * Send a successful JSON response.
   */
  static success<T>(
    res: Response,
    data: T,
    message = 'Success',
    statusCode = 200,
  ): Response {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    })
  }

  /**
   * Send an error JSON response.
   */
  static error(
    res: Response,
    message = 'An error occurred',
    statusCode = 500,
    errors?: unknown,
  ): Response {
    const body: Record<string, unknown> = {
      success: false,
      message,
    }

    if (errors !== undefined && errors !== null) {
      body.errors = errors
    }

    return res.status(statusCode).json(body)
  }

  /**
   * Send a paginated JSON response.
   */
  static paginated<T>(
    res: Response,
    data: T[],
    total: number,
    page: number,
    limit: number,
    message = 'Success',
    statusCode = 200,
  ): Response {
    const totalPages = Math.ceil(total / limit)

    return res.status(statusCode).json({
      success: true,
      message,
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    })
  }
}

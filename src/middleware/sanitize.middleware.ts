import { Request, Response, NextFunction } from 'express'
import xss from 'xss'

function sanitizeValue(value: any): any {
  if (typeof value === 'string') return xss(value)
  if (Array.isArray(value)) return value.map(sanitizeValue)
  if (value && typeof value === 'object') {
    const result: any = {}
    for (const key of Object.keys(value)) result[key] = sanitizeValue(value[key])
    return result
  }
  return value
}

export const sanitizeMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body) req.body = sanitizeValue(req.body)
  next()
}

import { rateLimit, RateLimitRequestHandler } from 'express-rate-limit'

const isDev = process.env.NODE_ENV !== 'production'

export const generalLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDev ? 1000 : 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => isDev,
  message: { success: false, message: 'Too many requests. Please try again after 15 minutes.' },
})

export const authLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDev ? 1000 : 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => isDev,
  message: { success: false, message: 'Too many authentication attempts. Please try again after 15 minutes.' },
})

export const uploadLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: isDev ? 1000 : 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => isDev,
  message: { success: false, message: 'Too many upload requests. Please try again after 1 hour.' },
})

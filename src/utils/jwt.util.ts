import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken'
import { JWTPayload } from '../types'
import { config } from '../config/env'

// ─── Custom Error ─────────────────────────────────────────────────────────────

export class AuthError extends Error {
  public readonly statusCode: number

  constructor(message = 'Authentication failed', statusCode = 401) {
    super(message)
    this.name = 'AuthError'
    this.statusCode = statusCode
    Object.setPrototypeOf(this, AuthError.prototype)
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const toJwtPayload = (decoded: JwtPayload | string): JWTPayload => {
  if (typeof decoded === 'string') {
    throw new AuthError('Invalid token payload')
  }

  const { id, email, role, agencyId } = decoded as JwtPayload & JWTPayload

  if (typeof id !== 'number' || typeof email !== 'string' || typeof role !== 'string') {
    throw new AuthError('Malformed token payload')
  }

  const payload: JWTPayload = { id, email, role }
  if (typeof agencyId === 'number') {
    payload.agencyId = agencyId
  }

  return payload
}

// ─── Token Generation ─────────────────────────────────────────────────────────

export const generateAccessToken = (payload: JWTPayload): string => {
  const options: SignOptions = {
    expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'],
  }
  return jwt.sign(payload, config.jwt.secret, options)
}

export const generateRefreshToken = (payload: JWTPayload): string => {
  const options: SignOptions = {
    expiresIn: config.jwt.refreshExpiresIn as SignOptions['expiresIn'],
  }
  return jwt.sign(payload, config.jwt.refreshSecret, options)
}

// ─── Token Verification ───────────────────────────────────────────────────────

export const verifyAccessToken = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret)
    return toJwtPayload(decoded as JwtPayload)
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new AuthError('Access token has expired', 401)
    }
    if (err instanceof jwt.JsonWebTokenError) {
      throw new AuthError('Invalid access token', 401)
    }
    throw new AuthError('Token verification failed', 401)
  }
}

export const verifyRefreshToken = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, config.jwt.refreshSecret)
    return toJwtPayload(decoded as JwtPayload)
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new AuthError('Refresh token has expired', 401)
    }
    if (err instanceof jwt.JsonWebTokenError) {
      throw new AuthError('Invalid refresh token', 401)
    }
    throw new AuthError('Refresh token verification failed', 401)
  }
}

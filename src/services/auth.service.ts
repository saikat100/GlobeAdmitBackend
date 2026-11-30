import crypto from 'crypto'
import { prisma } from '../config/database'
import { hashPassword, comparePassword } from '../utils/hash.util'
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  AuthError,
} from '../utils/jwt.util'
import { generateUniqueSlug } from '../utils/slug.util'
import { sendPasswordResetEmail } from '../utils/mailer.util'
import { config } from '../config/env'
import { JWTPayload } from '../types'

const PASSWORD_RESET_TOKEN_BYTES = 32
const PASSWORD_RESET_EXPIRY_MS = 60 * 60 * 1000 // 1 hour

const hashResetToken = (token: string): string =>
  crypto.createHash('sha256').update(token).digest('hex')

// ─── Types ────────────────────────────────────────────────────────────────────

// Mirror of the Prisma-generated User model (all scalar fields)
interface UserRecord {
  id: number
  name: string
  email: string
  password: string
  phone: string | null
  avatar: string | null
  role: string
  isActive: boolean
  isEmailVerified: boolean
  emailVerifiedAt: Date | null
  refreshToken: string | null
  passwordResetToken: string | null
  passwordResetExpires: Date | null
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}

// Mirror of the Prisma-generated Agency model
interface AgencyRecord {
  id: number
  userId: number
  name: string
  slug: string
  description: string | null
  logo: string | null
  coverImage: string | null
  address: string | null
  city: string | null
  country: string | null
  phone: string | null
  email: string | null
  website: string | null
  isVerified: boolean
  isActive: boolean
  licenseNumber: string | null
  licenseDocument: string | null
  rating: number
  totalReviews: number
  totalBookings: number
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}

export type SanitizedUser = Omit<UserRecord, 'password' | 'refreshToken'>

export type SanitizedUserWithAgency = SanitizedUser & {
  agency: AgencyRecord | null
}

export interface RegisterData {
  name: string
  email: string
  password: string
  phone?: string
  role?: 'USER' | 'AGENCY'
}

export interface LoginResult {
  user: SanitizedUser
  accessToken: string
  refreshToken: string
}

export interface RefreshResult {
  accessToken: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sanitizeUser = (user: UserRecord): SanitizedUser => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, refreshToken, ...safe } = user
  return safe
}

const sanitizeUserWithAgency = (
  user: UserRecord & { agency: AgencyRecord | null },
): SanitizedUserWithAgency => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, refreshToken, ...safe } = user
  return { ...safe, agency: user.agency }
}

const buildJwtPayload = (user: UserRecord, agencyId?: number): JWTPayload => {
  const payload: JWTPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
  }
  if (agencyId !== undefined) {
    payload.agencyId = agencyId
  }
  return payload
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const authService = {
  /**
   * Register a new user. If role is AGENCY, a stub agency record is created
   * using a unique slug derived from the user's name.
   */
  async register(data: RegisterData): Promise<LoginResult> {
    const { name, email, password, phone, role = 'USER' } = data

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      throw new AuthError('An account with this email already exists', 409)
    }

    const hashed = await hashPassword(password)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = await (prisma.user.create as any)({
      data: {
        name,
        email,
        password: hashed,
        phone: phone ?? null,
        role: role === 'AGENCY' ? 'AGENCY' : 'USER',
      },
    }) as UserRecord

    if (role === 'AGENCY') {
      const agencyName = (data as any).agencyName || name
      const slug = await generateUniqueSlug(agencyName, async (candidate) => {
        const hit = await prisma.agency.findUnique({ where: { slug: candidate } })
        return hit !== null
      })
      await prisma.agency.create({
        data: { userId: user.id, name: agencyName, slug } as any,
      })
    }

    const payload = buildJwtPayload(user)
    const accessToken = generateAccessToken(payload)
    const refreshToken = generateRefreshToken(payload)

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    })

    return { user: sanitizeUser(user), accessToken, refreshToken }
  },

  /**
   * Authenticate a user and return tokens.
   */
  async login(email: string, password: string): Promise<LoginResult> {
    const user = await prisma.user.findUnique({ where: { email } }) as UserRecord | null

    if (!user) {
      throw new AuthError('Invalid email or password', 401)
    }

    if (!user.isActive) {
      throw new AuthError('This account has been deactivated. Contact support if you think this is a mistake.', 403)
    }

    const passwordMatch = await comparePassword(password, user.password)
    if (!passwordMatch) {
      throw new AuthError('Invalid email or password', 401)
    }

    // Resolve agencyId if the user owns an agency
    let agencyId: number | undefined
    if (user.role === 'AGENCY') {
      const agency = await prisma.agency.findUnique({
        where: { userId: user.id },
        select: { id: true },
      })
      if (agency) {
        agencyId = agency.id
      }
    }

    const payload = buildJwtPayload(user, agencyId)
    const accessToken = generateAccessToken(payload)
    const refreshToken = generateRefreshToken(payload)

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    })

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    }
  },

  /**
   * Issue a new access token using a valid refresh token.
   */
  async refreshToken(token: string): Promise<RefreshResult> {
    const payload = verifyRefreshToken(token)

    const user = await prisma.user.findUnique({ where: { id: payload.id } }) as UserRecord | null

    if (!user || user.refreshToken !== token) {
      throw new AuthError('Your session has expired. Please log in again.', 401)
    }

    if (!user.isActive) {
      throw new AuthError('This account has been deactivated. Contact support if you think this is a mistake.', 403)
    }

    let agencyId: number | undefined
    if (user.role === 'AGENCY') {
      const agency = await prisma.agency.findUnique({
        where: { userId: user.id },
        select: { id: true },
      })
      if (agency) {
        agencyId = agency.id
      }
    }

    const newPayload = buildJwtPayload(user, agencyId)
    const accessToken = generateAccessToken(newPayload)

    return { accessToken }
  },

  /**
   * Clear the stored refresh token, effectively ending the session.
   */
  async logout(userId: number): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    })
  },

  /**
   * Return the authenticated user's profile including their agency (if any).
   */
  async getMe(userId: number): Promise<SanitizedUserWithAgency> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { agency: true },
    }) as (UserRecord & { agency: AgencyRecord | null }) | null

    if (!user) {
      throw new AuthError('User not found', 404)
    }

    return sanitizeUserWithAgency(user)
  },

  /**
   * Issue a password reset token and email it to the user, if an account
   * with that email exists. Always resolves silently (never reveals
   * whether the email is registered) to prevent account enumeration.
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email } }) as UserRecord | null
    if (!user || user.deletedAt) {
      return
    }

    const rawToken = crypto.randomBytes(PASSWORD_RESET_TOKEN_BYTES).toString('hex')
    const hashedToken = hashResetToken(rawToken)
    const expires = new Date(Date.now() + PASSWORD_RESET_EXPIRY_MS)

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: hashedToken,
        passwordResetExpires: expires,
      } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    })

    const resetUrl = `${config.client.url}/reset-password?token=${rawToken}`
    await sendPasswordResetEmail(user.email, user.name, resetUrl)
  },

  /**
   * Consume a password reset token: verify it's valid and unexpired, set
   * the new password, and invalidate the token plus any existing session.
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const hashedToken = hashResetToken(token)

    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: hashedToken,
        passwordResetExpires: { gt: new Date() },
      } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    }) as UserRecord | null

    if (!user) {
      throw new AuthError('This reset link is invalid or has expired', 400)
    }

    const hashed = await hashPassword(newPassword)

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashed,
        passwordResetToken: null,
        passwordResetExpires: null,
        refreshToken: null,
      } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    })
  },
}

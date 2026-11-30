// ─── Enums ────────────────────────────────────────────────────────────────────

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

// ─── Auth & API Types ─────────────────────────────────────────────────────────

export interface JWTPayload {
  id: number
  email: string
  role: string
  agencyId?: number
}

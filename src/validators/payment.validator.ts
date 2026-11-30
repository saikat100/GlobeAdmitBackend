import { z } from 'zod'

// ─── Create Payment Schema ────────────────────────────────────────────────────

export const createPaymentSchema = z.object({
  method: z.enum(['CARD', 'BANK_TRANSFER', 'CASH', 'ONLINE'], {
    error: 'Payment method must be one of: CARD, BANK_TRANSFER, CASH, ONLINE',
  }),

  transactionId: z
    .string()
    .max(200, 'Transaction ID must be at most 200 characters')
    .optional(),

  metadata: z
    .record(z.string(), z.unknown())
    .optional(),
})

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>

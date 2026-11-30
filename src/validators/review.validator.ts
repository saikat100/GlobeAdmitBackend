import { z } from 'zod'

// ─── Create Review Schema ─────────────────────────────────────────────────────

export const createReviewSchema = z.object({
  rating: z
    .number()
    .int('Rating must be an integer')
    .min(1, 'Rating must be at least 1')
    .max(5, 'Rating must be at most 5'),

  comment: z
    .string()
    .max(2000, 'Comment must be at most 2000 characters')
    .optional(),
})

export type CreateReviewInput = z.infer<typeof createReviewSchema>

// ─── Reply Schema ─────────────────────────────────────────────────────────────

export const replySchema = z.object({
  reply: z
    .string()
    .min(1, 'Reply cannot be empty')
    .max(1000, 'Reply must be at most 1000 characters'),
})

export type ReplyInput = z.infer<typeof replySchema>

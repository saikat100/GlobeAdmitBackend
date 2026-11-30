import { z } from 'zod'

// ─── Agency Validator ─────────────────────────────────────────────────────────

/**
 * Schema for updating agency profile fields.
 * All fields are optional — only supplied values are written.
 */
export const updateAgencySchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(200, 'Name must be at most 200 characters')
      .optional(),
    description: z
      .string()
      .max(5000, 'Description must be at most 5000 characters')
      .optional(),
    address: z
      .string()
      .max(300, 'Address must be at most 300 characters')
      .optional(),
    city: z
      .string()
      .max(100, 'City must be at most 100 characters')
      .optional(),
    country: z
      .string()
      .max(100, 'Country must be at most 100 characters')
      .optional(),
    phone: z
      .string()
      .max(20, 'Phone must be at most 20 characters')
      .optional(),
    email: z
      .string()
      .email('Must be a valid email address')
      .max(200, 'Email must be at most 200 characters')
      .optional(),
    website: z
      .string()
      .url('Must be a valid URL')
      .max(300, 'Website URL must be at most 300 characters')
      .optional()
      .or(z.literal('')),
  })
  .strict()

export type UpdateAgencyInput = z.infer<typeof updateAgencySchema>

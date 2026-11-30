import { z } from 'zod'

// ─── Price Type Enum ───────────────────────────────────────────────────────────

const PriceTypeEnum = z.enum(['FIXED', 'HOURLY', 'CUSTOM'])

// ─── Create Service Schema ─────────────────────────────────────────────────────

export const createServiceSchema = z.object({
  title: z
    .string()
    .min(3, 'Title must be at least 3 characters')
    .max(250, 'Title must be at most 250 characters')
    .trim(),

  categoryId: z
    .number()
    .int('categoryId must be an integer')
    .positive('categoryId must be a positive integer'),

  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .trim(),

  price: z
    .float64()
    .positive('Price must be a positive number'),

  priceType: PriceTypeEnum.default('FIXED'),

  currency: z
    .string()
    .min(3, 'Currency must be a valid 3-letter code')
    .max(10, 'Currency code must be at most 10 characters')
    .toUpperCase()
    .default('USD'),

  duration: z
    .number()
    .int('Duration must be an integer')
    .positive('Duration must be positive')
    .optional()
    .nullable(),

  durationUnit: z
    .string()
    .max(30, 'Duration unit must be at most 30 characters')
    .optional()
    .nullable(),

  features: z
    .array(z.string().min(1, 'Feature entry cannot be empty').max(500, 'Feature entry too long'))
    .optional()
    .default([]),

  requirements: z
    .array(z.string().min(1, 'Requirement entry cannot be empty').max(500, 'Requirement entry too long'))
    .optional()
    .default([]),
})

// ─── Update Service Schema ─────────────────────────────────────────────────────

export const updateServiceSchema = z.object({
  title: z
    .string()
    .min(3, 'Title must be at least 3 characters')
    .max(250, 'Title must be at most 250 characters')
    .trim()
    .optional(),

  categoryId: z
    .number()
    .int('categoryId must be an integer')
    .positive('categoryId must be a positive integer')
    .optional(),

  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .trim()
    .optional(),

  price: z
    .float64()
    .positive('Price must be a positive number')
    .optional(),

  priceType: PriceTypeEnum.optional(),

  currency: z
    .string()
    .min(3, 'Currency must be a valid 3-letter code')
    .max(10, 'Currency code must be at most 10 characters')
    .toUpperCase()
    .optional(),

  duration: z
    .number()
    .int('Duration must be an integer')
    .positive('Duration must be positive')
    .optional()
    .nullable(),

  durationUnit: z
    .string()
    .max(30, 'Duration unit must be at most 30 characters')
    .optional()
    .nullable(),

  features: z
    .array(z.string().min(1, 'Feature entry cannot be empty').max(500, 'Feature entry too long'))
    .optional(),

  requirements: z
    .array(z.string().min(1, 'Requirement entry cannot be empty').max(500, 'Requirement entry too long'))
    .optional(),

  isActive: z
    .boolean()
    .optional(),
})

// ─── Service Query Filter Schema ───────────────────────────────────────────────

export const serviceQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 1)),

  limit: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 10)),

  categoryId: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : undefined)),

  agencyId: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : undefined)),

  minPrice: z
    .string()
    .optional()
    .transform((v) => (v ? parseFloat(v) : undefined)),

  maxPrice: z
    .string()
    .optional()
    .transform((v) => (v ? parseFloat(v) : undefined)),

  isFeatured: z
    .string()
    .optional()
    .transform((v) => {
      if (v === 'true') return true
      if (v === 'false') return false
      return undefined
    }),

  search: z.string().optional(),

  sortBy: z
    .enum(['price', 'rating', 'createdAt'])
    .optional()
    .default('createdAt'),

  sortOrder: z
    .enum(['asc', 'desc'])
    .optional()
    .default('desc'),
})

// ─── Inferred Types ────────────────────────────────────────────────────────────

export type CreateServiceInput = z.infer<typeof createServiceSchema>
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>
export type ServiceQueryInput = z.infer<typeof serviceQuerySchema>

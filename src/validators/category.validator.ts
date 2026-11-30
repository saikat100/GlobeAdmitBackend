import { z } from 'zod'
import { generateSlug } from '../utils/slug.util'

// ─── Create Category Schema ────────────────────────────────────────────────────

export const createCategorySchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(150, 'Name must be at most 150 characters')
      .trim(),

    slug: z
      .string()
      .max(160, 'Slug must be at most 160 characters')
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')
      .optional(),

    icon: z
      .string()
      .max(100, 'Icon must be at most 100 characters')
      .optional()
      .nullable(),

    description: z
      .string()
      .max(1000, 'Description must be at most 1000 characters')
      .optional()
      .nullable(),

    sortOrder: z
      .number()
      .int('Sort order must be an integer')
      .min(0, 'Sort order must be non-negative')
      .optional()
      .default(0),
  })
  .transform((data) => ({
    ...data,
    // Auto-generate slug from name if not provided
    slug: data.slug ?? generateSlug(data.name),
  }))

// ─── Update Category Schema ────────────────────────────────────────────────────

export const updateCategorySchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(150, 'Name must be at most 150 characters')
    .trim()
    .optional(),

  slug: z
    .string()
    .max(160, 'Slug must be at most 160 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),

  icon: z
    .string()
    .max(100, 'Icon must be at most 100 characters')
    .optional()
    .nullable(),

  description: z
    .string()
    .max(1000, 'Description must be at most 1000 characters')
    .optional()
    .nullable(),

  sortOrder: z
    .number()
    .int('Sort order must be an integer')
    .min(0, 'Sort order must be non-negative')
    .optional(),

  isActive: z
    .boolean()
    .optional(),
})

// ─── Inferred Types ────────────────────────────────────────────────────────────

export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>

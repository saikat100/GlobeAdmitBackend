import { z } from 'zod'

// ─── Blog Validators ───────────────────────────────────────────────────────────

export const createBlogSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(300, 'Title too long'),
  content: z.string().min(10, 'Content must be at least 10 characters'),
  excerpt: z.string().max(500, 'Excerpt too long').optional(),
  thumbnail: z.string().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
})

export const updateBlogSchema = z.object({
  title: z.string().min(3).max(300).optional(),
  content: z.string().min(10).optional(),
  excerpt: z.string().max(500).nullable().optional(),
  thumbnail: z.string().nullable().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
})

export type CreateBlogInput = z.infer<typeof createBlogSchema>

// Override inferred type so nullable fields are explicitly string | null | undefined,
// which matches what the blog service and Prisma accept.
export type UpdateBlogInput = {
  title?: string
  content?: string
  excerpt?: string | null
  thumbnail?: string | null
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}

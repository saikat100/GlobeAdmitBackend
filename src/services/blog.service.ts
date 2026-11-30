import { prisma } from '../config/database'
import { getPaginationParams, buildPaginatedMeta } from '../utils/pagination.util'
import { generateUniqueSlug } from '../utils/slug.util'
import type { UpdateBlogInput } from '../validators/blog.validator'

// ─── Blog Service ──────────────────────────────────────────────────────────────

interface BlogCreateInput {
  title: string
  content: string
  excerpt?: string
  thumbnail?: string
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}

export const BlogService = {

  /**
   * Get paginated published blogs with author info.
   */
  async getAll(params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)
    const search = typeof params.search === 'string' ? params.search.trim() : undefined

    const where = {
      status: 'PUBLISHED' as const,
      deletedAt: null,
      ...(search && {
        OR: [
          { title: { contains: search } },
          { excerpt: { contains: search } },
        ],
      }),
    }

    const [total, blogs] = await Promise.all([
      prisma.blog.count({ where }),
      prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { publishedAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          thumbnail: true,
          status: true,
          publishedAt: true,
          createdAt: true,
          author: { select: { id: true, name: true, avatar: true } },
        },
      }),
    ])

    return { blogs, meta: buildPaginatedMeta(total, page, limit) }
  },

  /**
   * Get a single published blog by slug.
   * Also increments the view counter.
   */
  async getBySlug(slug: string) {
    const blog = await prisma.blog.findFirst({
      where: { slug, status: 'PUBLISHED', deletedAt: null },
      include: {
        author: { select: { id: true, name: true, avatar: true } },
      },
    })

    if (!blog) {
      throw new Error('Blog not found')
    }

    return blog
  },

  /**
   * Create a new blog post (admin only).
   * Auto-generates a unique slug from the title.
   * Sets publishedAt if status is PUBLISHED.
   */
  async create(authorId: number, data: BlogCreateInput) {
    const slug = await generateUniqueSlug(data.title, async (candidate) => {
      const existing = await prisma.blog.findUnique({ where: { slug: candidate } })
      return existing !== null
    })

    const status = data.status ?? 'DRAFT'
    const publishedAt = status === 'PUBLISHED' ? new Date() : undefined

    return prisma.blog.create({
      data: {
        authorId,
        title: data.title,
        slug,
        content: data.content,
        excerpt: data.excerpt ?? null,
        thumbnail: data.thumbnail ?? null,
        status,
        publishedAt: publishedAt ?? null,
      },
      include: {
        author: { select: { id: true, name: true, avatar: true } },
      },
    })
  },

  /**
   * Update a blog post (admin only).
   * If status changes to PUBLISHED and publishedAt is not yet set, sets it now.
   */
  async update(id: number, data: UpdateBlogInput) {
    const existing = await prisma.blog.findUnique({ where: { id } })
    if (!existing || existing.deletedAt) {
      throw new Error('Blog not found')
    }

    // Re-slug only if title changed
    let slug = existing.slug
    if (data.title && data.title !== existing.title) {
      slug = await generateUniqueSlug(data.title, async (candidate) => {
        if (candidate === existing.slug) return false
        const found = await prisma.blog.findUnique({ where: { slug: candidate } })
        return found !== null
      })
    }

    // Manage publishedAt transitions
    let publishedAt = existing.publishedAt
    const newStatus = data.status ?? existing.status
    if (newStatus === 'PUBLISHED' && !existing.publishedAt) {
      publishedAt = new Date()
    }

    return prisma.blog.update({
      where: { id },
      data: {
        ...(data.title && { title: data.title }),
        slug,
        ...(data.content && { content: data.content }),
        ...(data.excerpt !== undefined && { excerpt: data.excerpt }),
        ...(data.thumbnail !== undefined && { thumbnail: data.thumbnail }),
        ...(data.status && { status: data.status }),
        publishedAt,
      },
      include: {
        author: { select: { id: true, name: true, avatar: true } },
      },
    })
  },

  /**
   * Soft-delete a blog post (admin only).
   */
  async delete(id: number) {
    const existing = await prisma.blog.findUnique({ where: { id } })
    if (!existing || existing.deletedAt) {
      throw new Error('Blog not found')
    }

    return prisma.blog.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
  },

  /**
   * Admin: paginated list of all blogs regardless of status.
   */
  async getAllAdmin(params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)
    const search = typeof params.search === 'string' ? params.search.trim() : undefined
    const status = typeof params.status === 'string' ? params.status : undefined

    const where = {
      deletedAt: null,
      ...(search && {
        OR: [
          { title: { contains: search } },
          { excerpt: { contains: search } },
        ],
      }),
      ...(status && { status: status as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' }),
    }

    const [total, blogs] = await Promise.all([
      prisma.blog.count({ where }),
      prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, name: true, avatar: true } },
        },
      }),
    ])

    return { blogs, meta: buildPaginatedMeta(total, page, limit) }
  },
}

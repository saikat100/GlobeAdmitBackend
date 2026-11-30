import { prisma } from '../config/database'
import { generateUniqueSlug } from '../utils/slug.util'
import { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validator'

// ─── Category Service ──────────────────────────────────────────────────────────

export const categoryService = {
  /**
   * Retrieve all active categories ordered by sortOrder, each with a count
   * of their active (non-deleted) services.
   */
  async getAll() {
    const categories = await prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            services: {
              where: {
                isActive: true,
                deletedAt: null,
              },
            },
          },
        },
      },
    })

    return categories
  },

  /**
   * Retrieve a single category by ID with active services count.
   * Returns null if not found.
   */
  async getById(id: number) {
    const category = await prisma.serviceCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            services: {
              where: {
                isActive: true,
                deletedAt: null,
              },
            },
          },
        },
      },
    })

    return category
  },

  /**
   * Create a new category. If a slug is not provided (already auto-generated
   * by the validator transform), we still ensure uniqueness by appending a
   * suffix when a collision occurs.
   */
  async create(data: CreateCategoryInput) {
    const { name, slug: baseSlug, icon, description, sortOrder } = data

    const uniqueSlug = await generateUniqueSlug(baseSlug ?? name, async (candidate) => {
      const existing = await prisma.serviceCategory.findUnique({
        where: { slug: candidate },
        select: { id: true },
      })
      return existing !== null
    })

    const category = await prisma.serviceCategory.create({
      data: {
        name,
        slug: uniqueSlug,
        icon: icon ?? null,
        description: description ?? null,
        sortOrder: sortOrder ?? 0,
        isActive: true,
      },
    })

    return category
  },

  /**
   * Update an existing category. When the name changes and no explicit slug is
   * supplied, the slug is left unchanged to avoid breaking existing URLs.
   * If an explicit slug is provided it is made unique.
   */
  async update(id: number, data: UpdateCategoryInput) {
    const existing = await prisma.serviceCategory.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existing) {
      return null
    }

    let slug: string | undefined = data.slug

    if (slug !== undefined) {
      slug = await generateUniqueSlug(slug, async (candidate) => {
        const collision = await prisma.serviceCategory.findFirst({
          where: { slug: candidate, id: { not: id } },
          select: { id: true },
        })
        return collision !== null
      })
    }

    const updated = await prisma.serviceCategory.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(slug !== undefined && { slug }),
        ...(data.icon !== undefined && { icon: data.icon }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: {
        _count: {
          select: {
            services: {
              where: { isActive: true, deletedAt: null },
            },
          },
        },
      },
    })

    return updated
  },

  /**
   * Delete a category. Deletion is blocked if the category has any active
   * (non-deleted) services associated with it to preserve referential integrity.
   *
   * Returns:
   *  - `{ deleted: true }` on success
   *  - `{ deleted: false, reason: 'not_found' }` when the category does not exist
   *  - `{ deleted: false, reason: 'has_active_services', count: number }` when
   *    there are active services preventing deletion
   */
  async delete(id: number) {
    const category = await prisma.serviceCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            services: { where: { isActive: true, deletedAt: null } },
          },
        },
      },
    })

    if (!category) {
      return { deleted: false, reason: 'not_found' as const }
    }

    const activeServiceCount = category._count.services

    if (activeServiceCount > 0) {
      return {
        deleted: false,
        reason: 'has_active_services' as const,
        count: activeServiceCount,
      }
    }

    await prisma.serviceCategory.delete({ where: { id } })

    return { deleted: true as const }
  },
}

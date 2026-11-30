import { prisma } from '../config/database'
import { generateUniqueSlug } from '../utils/slug.util'
import { getPaginationParams, buildPaginatedMeta } from '../utils/pagination.util'
import {
  CreateServiceInput,
  UpdateServiceInput,
  ServiceQueryInput,
} from '../validators/service.validator'

// ─── Shared Selects ────────────────────────────────────────────────────────────

/**
 * Minimal agency fields included in list and detail responses.
 */
const agencySelect = {
  id: true,
  name: true,
  slug: true,
  logo: true,
  isVerified: true,
  rating: true,
  city: true,
  country: true,
} as const

/**
 * Minimal category fields.
 */
const categorySelect = {
  id: true,
  name: true,
  slug: true,
  icon: true,
} as const

/**
 * Review fields included in detail responses.
 */
const reviewSelect = {
  id: true,
  rating: true,
  comment: true,
  reply: true,
  repliedAt: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      name: true,
      avatar: true,
    },
  },
} as const

// ─── Where / OrderBy helpers ───────────────────────────────────────────────────

type SortOrder = 'asc' | 'desc'

interface ServiceWhereInput {
  isActive: boolean
  deletedAt: null
  categoryId?: number
  agencyId?: number
  isFeatured?: boolean
  title?: { contains: string }
  price?: { gte?: string; lte?: string }
}

interface ServiceOrderBy {
  price?: SortOrder
  rating?: SortOrder
  createdAt?: SortOrder
}

// ─── Service Service ───────────────────────────────────────────────────────────

export const serviceService = {
  /**
   * Return a paginated list of active services with optional filters.
   * Includes agency summary and category for each service.
   */
  async getAll(params: ServiceQueryInput) {
    const { page, limit, categoryId, agencyId, minPrice, maxPrice, isFeatured, search, sortBy, sortOrder } = params

    const { skip } = getPaginationParams({ page, limit })

    const where: ServiceWhereInput = {
      isActive: true,
      deletedAt: null,
      ...(categoryId !== undefined && { categoryId }),
      ...(agencyId !== undefined && { agencyId }),
      ...(isFeatured !== undefined && { isFeatured }),
      ...(search && { title: { contains: search } }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: String(minPrice) }),
          ...(maxPrice !== undefined && { lte: String(maxPrice) }),
        },
      }),
    }

    const orderBy: ServiceOrderBy =
      sortBy === 'price'
        ? { price: sortOrder }
        : sortBy === 'rating'
        ? { rating: sortOrder }
        : { createdAt: sortOrder }

    const [services, total] = await Promise.all([
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      prisma.service.findMany({ where: where as any, skip, take: limit, orderBy, include: { agency: { select: agencySelect }, category: { select: categorySelect } } }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      prisma.service.count({ where: where as any }),
    ])

    return {
      services,
      meta: buildPaginatedMeta(total, page, limit),
    }
  },

  /**
   * Return full service details by slug, including agency, category, and the
   * 5 most recent published reviews.
   */
  async getBySlug(slug: string) {
    const service = await prisma.service.findFirst({
      where: { slug, isActive: true, deletedAt: null },
      include: {
        agency: { select: agencySelect },
        category: { select: categorySelect },
        reviews: {
          where: { isPublished: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: reviewSelect,
        },
      },
    })

    return service
  },

  /**
   * Return full service details by ID, including agency, category, and the
   * 5 most recent published reviews.
   */
  async getById(id: number) {
    const service = await prisma.service.findFirst({
      where: { id, isActive: true, deletedAt: null },
      include: {
        agency: { select: agencySelect },
        category: { select: categorySelect },
        reviews: {
          where: { isPublished: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: reviewSelect,
        },
      },
    })

    return service
  },

  /**
   * Return up to `limit` featured active services sorted by rating descending.
   */
  async getFeatured(limit = 8) {
    const services = await prisma.service.findMany({
      where: { isFeatured: true, isActive: true, deletedAt: null },
      take: limit,
      orderBy: { rating: 'desc' },
      include: {
        agency: { select: agencySelect },
        category: { select: categorySelect },
      },
    })

    return services
  },

  /**
   * Create a new service for the given agency.
   * Validates that the agency exists, auto-generates a unique slug from the
   * service title, and stores features/requirements as JSON.
   *
   * Returns `null` if the agency does not exist.
   */
  async create(agencyId: number, data: CreateServiceInput) {
    const agency = await prisma.agency.findUnique({
      where: { id: agencyId },
      select: { id: true },
    })

    if (!agency) {
      return null
    }

    const slug = await generateUniqueSlug(data.title, async (candidate) => {
      const existing = await prisma.service.findUnique({
        where: { slug: candidate },
        select: { id: true },
      })
      return existing !== null
    })

    // Prisma Decimal fields accept numeric strings directly; JSON nullable
    // fields accept null or a plain JS value (array in this case).
    const service = await prisma.service.create({
      data: {
        agencyId,
        categoryId: data.categoryId,
        title: data.title,
        slug,
        description: data.description,
        price: String(data.price),
        priceType: data.priceType,
        currency: data.currency,
        duration: data.duration ?? null,
        durationUnit: data.durationUnit ?? null,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        features: (data.features && data.features.length > 0 ? data.features : null) as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        requirements: (data.requirements && data.requirements.length > 0 ? data.requirements : null) as any,
        isActive: true,
        isFeatured: false,
      },
      include: {
        agency: { select: agencySelect },
        category: { select: categorySelect },
      },
    })

    return service
  },

  /**
   * Update a service. Only the owning agency may update (agencyId is checked).
   *
   * Returns:
   *  - the updated service record on success
   *  - `{ error: 'not_found' }` when the service does not exist
   *  - `{ error: 'forbidden' }` when the caller is not the owner
   */
  async update(id: number, agencyId: number, data: UpdateServiceInput) {
    const existing = await prisma.service.findFirst({
      where: { id, isActive: true, deletedAt: null },
      select: { id: true, agencyId: true },
    })

    if (!existing) {
      return { error: 'not_found' as const }
    }

    if (existing.agencyId !== agencyId) {
      return { error: 'forbidden' as const }
    }

    // If title is being changed, regenerate a unique slug
    let slug: string | undefined
    if (data.title) {
      slug = await generateUniqueSlug(data.title, async (candidate) => {
        const collision = await prisma.service.findFirst({
          where: { slug: candidate, id: { not: id } },
          select: { id: true },
        })
        return collision !== null
      })
    }

    const updated = await prisma.service.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(slug !== undefined && { slug }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.price !== undefined && { price: String(data.price) }),
        ...(data.priceType !== undefined && { priceType: data.priceType }),
        ...(data.currency !== undefined && { currency: data.currency }),
        ...(data.duration !== undefined && { duration: data.duration }),
        ...(data.durationUnit !== undefined && { durationUnit: data.durationUnit }),
        ...(data.features !== undefined && {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          features: (data.features.length > 0 ? data.features : null) as any,
        }),
        ...(data.requirements !== undefined && {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          requirements: (data.requirements.length > 0 ? data.requirements : null) as any,
        }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: {
        agency: { select: agencySelect },
        category: { select: categorySelect },
      },
    })

    return updated
  },

  /**
   * Soft-delete a service.
   * - Agency owners can only delete their own services.
   * - Admins (role === 'ADMIN') can delete any service.
   *
   * Returns:
   *  - `{ deleted: true }` on success
   *  - `{ deleted: false, reason: 'not_found' }` when not found
   *  - `{ deleted: false, reason: 'forbidden' }` when the caller lacks permission
   */
  async delete(id: number, agencyId: number, role: string) {
    const service = await prisma.service.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, agencyId: true },
    })

    if (!service) {
      return { deleted: false, reason: 'not_found' as const }
    }

    if (role !== 'ADMIN' && service.agencyId !== agencyId) {
      return { deleted: false, reason: 'forbidden' as const }
    }

    await prisma.service.update({
      where: { id },
      data: { isActive: false, deletedAt: new Date() },
    })

    return { deleted: true as const }
  },

  /**
   * Toggle the isFeatured flag for a service (admin only operation).
   * Returns the updated service or null if not found.
   */
  async toggleFeatured(id: number) {
    const service = await prisma.service.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, isFeatured: true },
    })

    if (!service) {
      return null
    }

    const updated = await prisma.service.update({
      where: { id },
      data: { isFeatured: !service.isFeatured },
      include: {
        agency: { select: agencySelect },
        category: { select: categorySelect },
      },
    })

    return updated
  },

  /**
   * Toggle the isActive flag for a service (admin only operation).
   * Returns the updated service or null if not found.
   */
  async toggleActive(id: number) {
    const service = await prisma.service.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, isActive: true },
    })

    if (!service) {
      return null
    }

    const updated = await prisma.service.update({
      where: { id },
      data: { isActive: !service.isActive },
      include: {
        agency: { select: agencySelect },
        category: { select: categorySelect },
      },
    })

    return updated
  },
}

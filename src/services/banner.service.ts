import { prisma } from '../config/database'
import { getPaginationParams, buildPaginatedMeta } from '../utils/pagination.util'

// ─── Banner Positions ──────────────────────────────────────────────────────────

type BannerPosition = 'HOME_HERO' | 'HOME_MID' | 'SERVICES_TOP'

// ─── Input Types ───────────────────────────────────────────────────────────────

interface BannerCreateInput {
  title: string
  subtitle?: string
  image: string
  link?: string
  position?: BannerPosition
  isActive?: boolean
  sortOrder?: number
  startsAt?: string | Date
  endsAt?: string | Date
}

interface BannerUpdateInput extends Partial<BannerCreateInput> {
  // same optional fields
}

// ─── Banner Service ────────────────────────────────────────────────────────────

export const BannerService = {

  /**
   * Return all currently active banners, optionally filtered by position.
   * Respects startsAt / endsAt date boundaries.
   */
  async getActive(position?: BannerPosition) {
    const now = new Date()

    return prisma.banner.findMany({
      where: {
        isActive: true,
        ...(position && { position }),
        OR: [
          { startsAt: null },
          { startsAt: { lte: now } },
        ],
        AND: [
          {
            OR: [
              { endsAt: null },
              { endsAt: { gte: now } },
            ],
          },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    })
  },

  /**
   * Admin: paginated list of all banners.
   */
  async getAll(params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)
    const position = typeof params.position === 'string'
      ? params.position as BannerPosition
      : undefined
    const isActive = params.isActive !== undefined
      ? params.isActive === 'true' || params.isActive === true
      : undefined

    const where = {
      ...(position && { position }),
      ...(isActive !== undefined && { isActive }),
    }

    const [total, banners] = await Promise.all([
      prisma.banner.count({ where }),
      prisma.banner.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
    ])

    return { banners, meta: buildPaginatedMeta(total, page, limit) }
  },

  /**
   * Create a new banner.
   */
  async create(data: BannerCreateInput) {
    return prisma.banner.create({
      data: {
        title: data.title,
        subtitle: data.subtitle ?? null,
        image: data.image,
        link: data.link ?? null,
        position: data.position ?? 'HOME_HERO',
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 0,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        endsAt: data.endsAt ? new Date(data.endsAt) : null,
      },
    })
  },

  /**
   * Update an existing banner.
   */
  async update(id: number, data: BannerUpdateInput) {
    const existing = await prisma.banner.findUnique({ where: { id } })
    if (!existing) {
      throw new Error('Banner not found')
    }

    return prisma.banner.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.subtitle !== undefined && { subtitle: data.subtitle }),
        ...(data.image !== undefined && { image: data.image }),
        ...(data.link !== undefined && { link: data.link }),
        ...(data.position !== undefined && { position: data.position }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
        ...(data.startsAt !== undefined && { startsAt: data.startsAt ? new Date(data.startsAt) : null }),
        ...(data.endsAt !== undefined && { endsAt: data.endsAt ? new Date(data.endsAt) : null }),
      },
    })
  },

  /**
   * Delete a banner permanently.
   */
  async delete(id: number) {
    const existing = await prisma.banner.findUnique({ where: { id } })
    if (!existing) {
      throw new Error('Banner not found')
    }

    return prisma.banner.delete({ where: { id } })
  },
}

import { RequestHandler } from 'express'
import { BannerService } from '../services/banner.service'
import { ApiResponse } from '../utils/response.util'

// ─── Banner Controller ─────────────────────────────────────────────────────────

type BannerPosition = 'HOME_HERO' | 'HOME_MID' | 'SERVICES_TOP'

const VALID_POSITIONS: BannerPosition[] = ['HOME_HERO', 'HOME_MID', 'SERVICES_TOP']

function isValidPosition(value: unknown): value is BannerPosition {
  return typeof value === 'string' && VALID_POSITIONS.includes(value as BannerPosition)
}

/**
 * GET /banners/active
 * Public: all active banners, optionally filtered by position.
 * Query: position
 */
export const getActiveBanners: RequestHandler = async (req, res): Promise<void> => {
  try {
    const position = isValidPosition(req.query.position) ? req.query.position : undefined
    const banners = await BannerService.getActive(position)
    ApiResponse.success(res, banners, 'Active banners retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve banners', 500, error)
  }
}

/**
 * GET /banners
 * Admin: paginated list of all banners.
 * Query: page, limit, position, isActive
 */
export const getAllBanners: RequestHandler = async (req, res): Promise<void> => {
  try {
    const result = await BannerService.getAll(req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.banners,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Banners retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve banners', 500, error)
  }
}

/**
 * POST /banners
 * Admin: create a banner.
 * Body: { title, image, subtitle?, link?, position?, isActive?, sortOrder?, startsAt?, endsAt? }
 */
export const createBanner: RequestHandler = async (req, res): Promise<void> => {
  try {
    const body = req.body as {
      title?: unknown
      image?: unknown
      subtitle?: string
      link?: string
      position?: BannerPosition
      isActive?: boolean
      sortOrder?: number
      startsAt?: string
      endsAt?: string
    }

    if (!body.title || typeof body.title !== 'string') {
      ApiResponse.error(res, 'title is required', 422)
      return
    }
    if (!body.image || typeof body.image !== 'string') {
      ApiResponse.error(res, 'image is required', 422)
      return
    }

    const banner = await BannerService.create({
      title: body.title,
      image: body.image,
      subtitle: body.subtitle,
      link: body.link,
      position: body.position,
      isActive: body.isActive,
      sortOrder: body.sortOrder,
      startsAt: body.startsAt,
      endsAt: body.endsAt,
    })

    ApiResponse.success(res, banner, 'Banner created successfully', 201)
  } catch (error) {
    ApiResponse.error(res, 'Failed to create banner', 500, error)
  }
}

/**
 * PATCH /banners/:id
 * Admin: update a banner.
 * Body: partial banner fields.
 */
export const updateBanner: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id as string, 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid banner ID', 400)
      return
    }

    const banner = await BannerService.update(id, req.body)
    ApiResponse.success(res, banner, 'Banner updated successfully')
  } catch (error) {
    if (error instanceof Error && error.message === 'Banner not found') {
      ApiResponse.error(res, 'Banner not found', 404)
      return
    }
    ApiResponse.error(res, 'Failed to update banner', 500, error)
  }
}

/**
 * DELETE /banners/:id
 * Admin: permanently delete a banner.
 */
export const deleteBanner: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id as string, 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid banner ID', 400)
      return
    }

    await BannerService.delete(id)
    ApiResponse.success(res, null, 'Banner deleted successfully')
  } catch (error) {
    if (error instanceof Error && error.message === 'Banner not found') {
      ApiResponse.error(res, 'Banner not found', 404)
      return
    }
    ApiResponse.error(res, 'Failed to delete banner', 500, error)
  }
}

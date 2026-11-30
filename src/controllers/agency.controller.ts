import { RequestHandler } from 'express'
import { AgencyService } from '../services/agency.service'
import { ApiResponse } from '../utils/response.util'

// ─── Agency Controller ────────────────────────────────────────────────────────

/**
 * GET /agencies
 * Public. Returns a paginated, filterable list of agencies.
 * Query params: page, limit, search, isVerified, city
 */
export const getAllAgencies: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const {
      page,
      limit,
      search,
      isVerified,
      city,
    } = req.query as Record<string, string | undefined>

    const params = {
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      search,
      city,
      isVerified:
        isVerified === 'true' ? true : isVerified === 'false' ? false : undefined,
    }

    const { agencies, total, page: pg, limit: lim } = await AgencyService.getAll(params)

    ApiResponse.paginated(res, agencies, total, pg, lim, 'Agencies retrieved successfully')
  } catch (err) {
    next(err)
  }
}

/**
 * GET /agencies/:slug
 * Public. Returns a single agency with its top services and recent reviews.
 */
export const getAgencyBySlug: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const slug = req.params.slug as string
    const agency = await AgencyService.getBySlug(slug)

    if (!agency) {
      ApiResponse.error(res, 'Agency not found', 404)
      return
    }

    ApiResponse.success(res, agency, 'Agency retrieved successfully')
  } catch (err) {
    next(err)
  }
}

/**
 * PUT /agencies/:id
 * Protected (AGENCY role). Updates mutable profile fields of the agency.
 * The authenticated user must own the agency.
 */
export const updateAgency: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const agencyId = parseInt(String(req.params.id), 10)

    if (isNaN(agencyId)) {
      ApiResponse.error(res, 'Invalid agency ID', 400)
      return
    }

    // Ensure the acting user owns this agency
    if (req.user!.agencyId !== agencyId) {
      ApiResponse.error(res, 'You are not authorized to update this agency', 403)
      return
    }

    const updated = await AgencyService.update(agencyId, req.body)

    ApiResponse.success(res, updated, 'Agency updated successfully')
  } catch (err) {
    next(err)
  }
}

/**
 * GET /agencies/dashboard
 * Protected (AGENCY role). Returns KPI stats for the authenticated agency.
 */
export const getAgencyDashboard: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const agencyId = req.user!.agencyId

    if (!agencyId) {
      ApiResponse.error(res, 'No agency linked to your account', 403)
      return
    }

    const stats = await AgencyService.getDashboard(agencyId)

    ApiResponse.success(res, stats, 'Dashboard statistics retrieved successfully')
  } catch (err) {
    next(err)
  }
}

/**
 * GET /agencies/bookings
 * Protected (AGENCY role). Returns paginated bookings for the authenticated agency.
 * Query params: page, limit, status
 */
export const getAgencyBookings: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const agencyId = req.user!.agencyId

    if (!agencyId) {
      ApiResponse.error(res, 'No agency linked to your account', 403)
      return
    }

    const { page, limit, status } = req.query as Record<string, string | undefined>

    const params = {
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      // Cast to the enum type the service expects; validated at DB level
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      status: status as any,
    }

    const { bookings, total, page: pg, limit: lim } = await AgencyService.getBookings(
      agencyId,
      params,
    )

    ApiResponse.paginated(res, bookings, total, pg, lim, 'Bookings retrieved successfully')
  } catch (err) {
    next(err)
  }
}

/**
 * POST /agencies/:id/verify
 * Protected (ADMIN role). Toggles the isVerified flag on an agency.
 */
export const verifyAgency: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const agencyId = parseInt(String(req.params.id), 10)

    if (isNaN(agencyId)) {
      ApiResponse.error(res, 'Invalid agency ID', 400)
      return
    }

    const agency = await AgencyService.verify(agencyId)

    if (!agency) {
      ApiResponse.error(res, 'Agency not found', 404)
      return
    }

    const action = agency.isVerified ? 'verified' : 'unverified'
    ApiResponse.success(res, agency, `Agency ${action} successfully`)
  } catch (err) {
    next(err)
  }
}

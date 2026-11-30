import { RequestHandler } from 'express'
import { serviceService } from '../services/service.service'
import { ApiResponse } from '../utils/response.util'
import { serviceQuerySchema } from '../validators/service.validator'

// ─── Service Controller ────────────────────────────────────────────────────────

/**
 * GET /api/services
 * Public – paginated list of active services with filters.
 */
export const getAllServices: RequestHandler = async (req, res): Promise<void> => {
  try {
    const parseResult = serviceQuerySchema.safeParse(req.query)

    if (!parseResult.success) {
      ApiResponse.error(res, 'Invalid query parameters', 400, parseResult.error.issues)
      return
    }

    const { services, meta } = await serviceService.getAll(parseResult.data)

    ApiResponse.paginated(res, services, meta.total, meta.page, meta.limit, 'Services retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve services', 500, error)
  }
}

/**
 * GET /api/services/featured
 * Public – returns up to N featured services.
 */
export const getFeaturedServices: RequestHandler = async (req, res): Promise<void> => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 8
    const safeLimit = isNaN(limit) || limit < 1 ? 8 : Math.min(limit, 50)

    const services = await serviceService.getFeatured(safeLimit)
    ApiResponse.success(res, services, 'Featured services retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve featured services', 500, error)
  }
}

/**
 * GET /api/services/:id
 * Public – returns a service by ID with full details.
 */
export const getServiceById: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)

    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid service ID', 400)
      return
    }

    const service = await serviceService.getById(id)

    if (!service) {
      ApiResponse.error(res, 'Service not found', 404)
      return
    }

    ApiResponse.success(res, service, 'Service retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve service', 500, error)
  }
}

/**
 * GET /api/services/slug/:slug
 * Public – returns a service by its URL slug with full details.
 */
export const getServiceBySlug: RequestHandler = async (req, res): Promise<void> => {
  try {
    const slug = String(req.params.slug)

    if (!slug) {
      ApiResponse.error(res, 'Slug is required', 400)
      return
    }

    const service = await serviceService.getBySlug(slug)

    if (!service) {
      ApiResponse.error(res, 'Service not found', 404)
      return
    }

    ApiResponse.success(res, service, 'Service retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve service', 500, error)
  }
}

/**
 * POST /api/services
 * Agency only – create a new service for the authenticated agency.
 * Body is pre-validated by the validate middleware (createServiceSchema).
 */
export const createService: RequestHandler = async (req, res): Promise<void> => {
  try {
    const agencyId = req.user?.agencyId

    if (!agencyId) {
      ApiResponse.error(res, 'Agency profile not found for this account', 403)
      return
    }

    const service = await serviceService.create(agencyId, req.body)

    if (!service) {
      ApiResponse.error(res, 'Agency not found or inactive', 404)
      return
    }

    ApiResponse.success(res, service, 'Service created successfully', 201)
  } catch (error) {
    ApiResponse.error(res, 'Failed to create service', 500, error)
  }
}

/**
 * PATCH /api/services/:id
 * Agency only – update a service owned by the authenticated agency.
 * Body is pre-validated by the validate middleware (updateServiceSchema).
 */
export const updateService: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)

    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid service ID', 400)
      return
    }

    const agencyId = req.user?.agencyId

    if (!agencyId) {
      ApiResponse.error(res, 'Agency profile not found for this account', 403)
      return
    }

    const result = await serviceService.update(id, agencyId, req.body)

    if ('error' in result) {
      if (result.error === 'not_found') {
        ApiResponse.error(res, 'Service not found', 404)
        return
      }
      if (result.error === 'forbidden') {
        ApiResponse.error(res, 'You do not have permission to update this service', 403)
        return
      }
    }

    ApiResponse.success(res, result, 'Service updated successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to update service', 500, error)
  }
}

/**
 * DELETE /api/services/:id
 * Agency or Admin – soft-delete a service.
 * Agencies can only delete their own services; admins can delete any.
 */
export const deleteService: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)

    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid service ID', 400)
      return
    }

    const role = req.user?.role ?? ''
    // For non-admin callers, agencyId must be present
    const agencyId = req.user?.agencyId ?? 0

    if (role !== 'ADMIN' && agencyId === 0) {
      ApiResponse.error(res, 'Agency profile not found for this account', 403)
      return
    }

    const result = await serviceService.delete(id, agencyId, role)

    if (!result.deleted) {
      if (result.reason === 'not_found') {
        ApiResponse.error(res, 'Service not found', 404)
        return
      }
      if (result.reason === 'forbidden') {
        ApiResponse.error(res, 'You do not have permission to delete this service', 403)
        return
      }
    }

    ApiResponse.success(res, null, 'Service deleted successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to delete service', 500, error)
  }
}

/**
 * PATCH /api/services/:id/featured
 * Admin only – toggle isFeatured flag on a service.
 */
export const toggleFeaturedService: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)

    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid service ID', 400)
      return
    }

    const service = await serviceService.toggleFeatured(id)

    if (!service) {
      ApiResponse.error(res, 'Service not found', 404)
      return
    }

    const status = service.isFeatured ? 'featured' : 'unfeatured'
    ApiResponse.success(res, service, `Service ${status} successfully`)
  } catch (error) {
    ApiResponse.error(res, 'Failed to toggle featured status', 500, error)
  }
}

/**
 * PATCH /api/services/:id/active
 * Admin only – toggle isActive flag on a service.
 */
export const toggleActiveService: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)

    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid service ID', 400)
      return
    }

    const service = await serviceService.toggleActive(id)

    if (!service) {
      ApiResponse.error(res, 'Service not found', 404)
      return
    }

    const status = service.isActive ? 'activated' : 'deactivated'
    ApiResponse.success(res, service, `Service ${status} successfully`)
  } catch (error) {
    ApiResponse.error(res, 'Failed to toggle active status', 500, error)
  }
}

import { RequestHandler } from 'express'
import { DocumentService } from '../services/document.service'
import { ApiResponse } from '../utils/response.util'

// ─── Document Controller ───────────────────────────────────────────────────────

/**
 * POST /documents/booking/:bookingId
 * Upload a document for a booking.
 * Multipart field: `document`
 * Body field: `name` (human-readable label)
 */
export const uploadDocument: RequestHandler = async (req, res): Promise<void> => {
  try {
    const bookingId = parseInt(req.params.bookingId as string, 10)
    if (isNaN(bookingId)) {
      ApiResponse.error(res, 'Invalid booking ID', 400)
      return
    }

    if (!req.file) {
      ApiResponse.error(res, 'No file uploaded. Use multipart/form-data with field "document"', 400)
      return
    }

    const name = typeof req.body.name === 'string' && req.body.name.trim()
      ? req.body.name.trim()
      : req.file.originalname

    const doc = await DocumentService.upload(bookingId, req.user!.id, req.file, name)
    ApiResponse.success(res, doc, 'Document uploaded successfully', 201)
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Booking not found') {
        ApiResponse.error(res, 'Booking not found', 404)
        return
      }
      if (error.message === 'Access denied') {
        ApiResponse.error(res, "You don't have access to these documents", 403)
        return
      }
    }
    ApiResponse.error(res, 'Failed to upload document', 500, error)
  }
}

/**
 * GET /documents/booking/:bookingId
 * Get all documents for a booking.
 */
export const getDocumentsByBooking: RequestHandler = async (req, res): Promise<void> => {
  try {
    const bookingId = parseInt(req.params.bookingId as string, 10)
    if (isNaN(bookingId)) {
      ApiResponse.error(res, 'Invalid booking ID', 400)
      return
    }

    const docs = await DocumentService.getByBooking(bookingId, req.user!.id, req.user!.role)
    ApiResponse.success(res, docs, 'Documents retrieved successfully')
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Booking not found') {
        ApiResponse.error(res, 'Booking not found', 404)
        return
      }
      if (error.message === 'Access denied') {
        ApiResponse.error(res, "You don't have access to these documents", 403)
        return
      }
    }
    ApiResponse.error(res, 'Failed to retrieve documents', 500, error)
  }
}

/**
 * DELETE /documents/:id
 * Delete a document by ID.
 */
export const deleteDocument: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id as string, 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid document ID', 400)
      return
    }

    await DocumentService.delete(id, req.user!.id, req.user!.role)
    ApiResponse.success(res, null, 'Document deleted successfully')
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Document not found') {
        ApiResponse.error(res, 'Document not found', 404)
        return
      }
      if (error.message === 'Access denied') {
        ApiResponse.error(res, "You don't have access to these documents", 403)
        return
      }
    }
    ApiResponse.error(res, 'Failed to delete document', 500, error)
  }
}

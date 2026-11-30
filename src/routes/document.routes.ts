import { Router } from 'express'
import { authenticateToken } from '../middleware/auth.middleware'
import { documentUpload } from '../middleware/upload.middleware'
import {
  uploadDocument,
  getDocumentsByBooking,
  deleteDocument,
} from '../controllers/document.controller'

// ─── Document Router ───────────────────────────────────────────────────────────

const router = Router()

// All document routes require authentication.
router.use(authenticateToken)

/**
 * POST /api/documents/booking/:bookingId
 * Upload a document for a booking.
 * Multipart/form-data: field `document` (file) + optional `name` (text).
 * Max size: 10 MB. Accepted types: PDF, DOC, DOCX, PNG, JPEG.
 */
router.post('/booking/:bookingId', documentUpload, uploadDocument)

/**
 * GET /api/documents/booking/:bookingId
 * List all documents attached to a booking.
 * Access: owner (USER), agency member (AGENCY), or admin (ADMIN).
 */
router.get('/booking/:bookingId', getDocumentsByBooking)

/**
 * DELETE /api/documents/:id
 * Delete a document.
 * Access: document owner or ADMIN.
 */
router.delete('/:id', deleteDocument)

export default router

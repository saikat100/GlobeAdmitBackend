import { Router } from 'express'
import { authenticateToken } from '../middleware/auth.middleware'
import { imageUpload } from '../middleware/upload.middleware'
import { uploadImage } from '../controllers/upload.controller'

// ─── Upload Router ─────────────────────────────────────────────────────────────

const router = Router()

/**
 * POST /api/uploads
 * Generic authenticated image upload (service thumbnails, agency logo/cover, etc).
 * Multipart/form-data: field `image` (file). Max size: 5 MB. Types: JPEG, PNG, WebP, GIF.
 */
router.post('/', authenticateToken, imageUpload, uploadImage)

export default router

import { RequestHandler } from 'express'
import { ApiResponse } from '../utils/response.util'
import { uploadToImageBB } from '../utils/upload.util'
import { logger } from '../utils/logger.util'

/**
 * POST /api/v1/uploads
 * Generic authenticated image upload (service thumbnails, agency logo/cover, etc).
 * Multipart/form-data: field `image` (file).
 */
export const uploadImage: RequestHandler = async (req, res): Promise<void> => {
  try {
    const file = req.file
    if (!file) {
      ApiResponse.error(res, 'No file uploaded. Use multipart/form-data with field "image"', 400)
      return
    }

    const url = await uploadToImageBB(file.buffer, file.originalname)
    ApiResponse.success(res, { url }, 'Image uploaded successfully', 201)
  } catch (error) {
    logger.error('uploadImage error', { error: (error as Error).message })
    ApiResponse.error(res, 'Failed to upload image', 500, error)
  }
}

import axios from 'axios'
import FormData from 'form-data'
import { config } from '../config/env'
import { logger } from './logger.util'

/**
 * Upload a file buffer to ImageBB and return the hosted URL.
 * Falls back to a deterministic placeholder URL when no real API key is
 * configured (development / test environments).
 */
export async function uploadToImageBB(
  buffer: Buffer,
  originalName: string,
): Promise<string> {
  const apiKey = config.imagebb.apiKey

  if (!apiKey || apiKey === 'your_imagebb_api_key_here') {
    logger.warn('IMAGEBB_API_KEY not configured – using placeholder image URL')
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_')
    return `https://placeholder.globeadmit.com/uploads/${Date.now()}-${safeName}`
  }

  const form = new FormData()
  form.append('image', buffer.toString('base64'))
  form.append('name', originalName)

  const response = await axios.post<{
    success: boolean
    data: { url: string; display_url: string }
  }>(`https://api.imgbb.com/1/upload?key=${apiKey}`, form, {
    headers: form.getHeaders(),
    timeout: 15_000,
  })

  if (!response.data.success) {
    throw new Error('ImageBB upload failed')
  }

  return response.data.data.url
}

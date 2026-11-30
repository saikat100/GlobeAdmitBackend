import multer, { Multer, StorageEngine, FileFilterCallback } from 'multer'
import { Request } from 'express'

// ─── Storage ───────────────────────────────────────────────────────────────────

const memoryStorage: StorageEngine = multer.memoryStorage()

// ─── File Filter Factories ─────────────────────────────────────────────────────

type MimeSet = ReadonlySet<string>

const makeFileFilter =
  (allowedMimes: MimeSet) =>
  (_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void => {
    if (allowedMimes.has(file.mimetype)) {
      cb(null, true)
    } else {
      cb(
        new multer.MulterError(
          'LIMIT_UNEXPECTED_FILE',
          `Unsupported file type: ${file.mimetype}. Allowed: ${[...allowedMimes].join(', ')}`,
        ),
      )
    }
  }

// ─── Allowed MIME Types ────────────────────────────────────────────────────────

const IMAGE_MIMES: MimeSet = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
])

const DOCUMENT_MIMES: MimeSet = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
])

// ─── Multer Instances ──────────────────────────────────────────────────────────

const imageMulter: Multer = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: makeFileFilter(IMAGE_MIMES),
})

const documentMulter: Multer = multer({
  storage: memoryStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: makeFileFilter(DOCUMENT_MIMES),
})

const galleryMulter: Multer = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per file
    files: 5,
  },
  fileFilter: makeFileFilter(IMAGE_MIMES),
})

// ─── Exported Middleware ───────────────────────────────────────────────────────

/**
 * Handles a single image upload in the `image` field.
 * Accepted types: JPEG, PNG, WebP, GIF.
 * Maximum size: 5 MB.
 */
export const imageUpload = imageMulter.single('image')

/**
 * Handles a single document upload in the `document` field.
 * Accepted types: PDF, DOC, DOCX, PNG, JPEG.
 * Maximum size: 10 MB.
 */
export const documentUpload = documentMulter.single('document')

/**
 * Handles up to 5 images in the `images` field.
 * Accepted types: JPEG, PNG, WebP, GIF.
 * Maximum size: 5 MB per file.
 */
export const galleryUpload = galleryMulter.array('images', 5)

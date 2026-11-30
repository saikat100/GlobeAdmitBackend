import { prisma } from '../config/database'
import { uploadToImageBB } from '../utils/upload.util'

// ─── Document Service ──────────────────────────────────────────────────────────

export const DocumentService = {

  /**
   * Upload a file to ImageBB (or placeholder), persist the record in the DB.
   *
   * @param bookingId - The booking this document belongs to.
   * @param userId    - The user uploading the document.
   * @param file      - The multer file object (memory storage).
   * @param name      - Human-readable document name (e.g. "Passport copy").
   */
  async upload(
    bookingId: number,
    userId: number,
    file: Express.Multer.File,
    name: string,
  ) {
    // Verify the booking exists and the user is allowed to upload
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { userId: true, agencyId: true },
    })

    if (!booking) {
      throw new Error('Booking not found')
    }

    if (booking.userId !== userId) {
      throw new Error("You don't have access to this booking")
    }

    const fileUrl = await uploadToImageBB(file.buffer, file.originalname)

    return prisma.bookingDocument.create({
      data: {
        bookingId,
        userId,
        name,
        fileUrl,
        fileType: file.mimetype,
        fileSize: file.size,
      },
    })
  },

  /**
   * Get all documents for a booking.
   * Clients may only see their own booking's documents.
   * Agency users may see documents for their agency's bookings.
   * Admins may see all.
   */
  async getByBooking(bookingId: number, userId: number, role: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { userId: true, agencyId: true },
    })

    if (!booking) {
      throw new Error('Booking not found')
    }

    // Access control
    if (role === 'USER' && booking.userId !== userId) {
      throw new Error("You don't have access to this booking")
    }

    if (role === 'AGENCY') {
      // Verify this user belongs to the agency that owns the booking
      const agency = await prisma.agency.findUnique({
        where: { userId },
        select: { id: true },
      })
      if (!agency || agency.id !== booking.agencyId) {
        throw new Error("You don't have access to this booking")
      }
    }

    return prisma.bookingDocument.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } },
      },
    })
  },

  /**
   * Delete a document by ID.
   * Owners and admins may delete; agency users cannot.
   */
  async delete(id: number, userId: number, role: string) {
    const doc = await prisma.bookingDocument.findUnique({ where: { id } })

    if (!doc) {
      throw new Error('Document not found')
    }

    if (role !== 'ADMIN' && doc.userId !== userId) {
      throw new Error("You don't have access to this booking")
    }

    return prisma.bookingDocument.delete({ where: { id } })
  },
}

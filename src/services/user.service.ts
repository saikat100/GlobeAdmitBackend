import { prisma } from '../config/database'
import { BookingStatus } from '@prisma/client'

// ─── User Service ─────────────────────────────────────────────────────────────

export class UserService {
  /**
   * Fetch a user by ID including their linked agency (if any).
   * The password field is omitted from the returned object.
   */
  static async getProfile(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
      include: {
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            coverImage: true,
            city: true,
            country: true,
            isVerified: true,
            isActive: true,
            rating: true,
            totalReviews: true,
          },
        },
      },
    })

    if (!user) return null

    // Omit the password from the returned object
    const { password: _password, ...safeUser } = user
    return safeUser
  }

  /**
   * Update allowed profile fields (name, phone) for a user.
   * Returns the updated user without the password.
   */
  static async updateProfile(
    userId: number,
    data: { name?: string; phone?: string },
  ) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.phone !== undefined && { phone: data.phone }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        createdAt: true,
        updatedAt: true,
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            isVerified: true,
          },
        },
      },
    })

    return updated
  }

  /**
   * Aggregate booking statistics for a given user dashboard.
   */
  static async getDashboardStats(userId: number) {
    const [
      totalBookings,
      pending,
      confirmed,
      inProgress,
      completed,
      cancelled,
      spentAggregate,
    ] = await Promise.all([
      prisma.booking.count({ where: { userId } }),
      prisma.booking.count({ where: { userId, status: BookingStatus.PENDING } }),
      prisma.booking.count({ where: { userId, status: BookingStatus.CONFIRMED } }),
      prisma.booking.count({ where: { userId, status: BookingStatus.IN_PROGRESS } }),
      prisma.booking.count({ where: { userId, status: BookingStatus.COMPLETED } }),
      prisma.booking.count({ where: { userId, status: BookingStatus.CANCELLED } }),
      prisma.booking.aggregate({
        where: { userId, status: BookingStatus.COMPLETED },
        _sum: { totalAmount: true },
      }),
    ])

    return {
      totalBookings,
      pending,
      confirmed,
      inProgress,
      completed,
      cancelled,
      totalSpent: Number(spentAggregate._sum.totalAmount ?? 0),
    }
  }
}

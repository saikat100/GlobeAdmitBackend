import { prisma } from '../config/database'
import { getPaginationParams, buildPaginatedMeta } from '../utils/pagination.util'

// ─── Admin Service ─────────────────────────────────────────────────────────────

export const AdminService = {

  /**
   * Aggregate dashboard statistics for the admin panel.
   */
  async getDashboard() {
    const now = new Date()

    // Compute the start of the last 6 calendar months (inclusive of the current month)
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)

    const [
      totalUsers,
      totalAgencies,
      totalBookings,
      revenueAgg,
      pendingVerifications,
      recentBookings,
      rawMonthlyRevenue,
      rawUserGrowth,
    ] = await Promise.all([
      // Total registered users (non-agency role)
      prisma.user.count({ where: { deletedAt: null } }),

      // Total agencies
      prisma.agency.count({ where: { deletedAt: null } }),

      // Total bookings
      prisma.booking.count(),

      // Sum of payments with COMPLETED status
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: { status: 'COMPLETED' },
      }),

      // Agencies awaiting verification (most-overdue first)
      prisma.agency.findMany({
        where: { isVerified: false, deletedAt: null },
        take: 10,
        orderBy: { createdAt: 'asc' },
      }),

      // 10 most recent bookings with relations
      prisma.booking.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          service: { select: { id: true, title: true, thumbnail: true } },
          user: { select: { id: true, name: true, email: true, avatar: true } },
          agency: { select: { id: true, name: true, logo: true } },
        },
      }),

      // Monthly revenue for the last 6 months
      prisma.payment.findMany({
        where: {
          status: 'COMPLETED',
          paidAt: { gte: sixMonthsAgo },
        },
        select: { amount: true, paidAt: true },
      }),

      // Monthly user signups for the last 6 months
      prisma.user.findMany({
        where: { createdAt: { gte: sixMonthsAgo }, deletedAt: null },
        select: { createdAt: true },
      }),
    ])

    // Transform monthly revenue into grouped { month, revenue } array
    const revenueMap: Record<string, number> = {}
    for (const p of rawMonthlyRevenue) {
      if (!p.paidAt) continue
      const key = `${p.paidAt.getFullYear()}-${String(p.paidAt.getMonth() + 1).padStart(2, '0')}`
      revenueMap[key] = (revenueMap[key] ?? 0) + Number(p.amount)
    }

    const revenueChart = Object.entries(revenueMap)
      .map(([month, revenue]) => ({ month, revenue }))
      .sort((a, b) => a.month.localeCompare(b.month))

    // Transform monthly signups into grouped { month, users } array
    const growthMap: Record<string, number> = {}
    for (const u of rawUserGrowth) {
      const key = `${u.createdAt.getFullYear()}-${String(u.createdAt.getMonth() + 1).padStart(2, '0')}`
      growthMap[key] = (growthMap[key] ?? 0) + 1
    }

    const userGrowth = Object.entries(growthMap)
      .map(([month, users]) => ({ month, users }))
      .sort((a, b) => a.month.localeCompare(b.month))

    return {
      stats: {
        totalUsers,
        totalAgencies,
        totalBookings,
        totalRevenue: Number(revenueAgg._sum.amount ?? 0),
      },
      userGrowth,
      revenueChart,
      pendingVerifications,
      recentBookings,
    }
  },

  /**
   * Paginated list of all users with optional search and agency info.
   */
  async getUsers(params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)
    const search = typeof params.search === 'string' ? params.search.trim() : undefined
    const role = typeof params.role === 'string' ? params.role : undefined
    const isActive = params.isActive !== undefined
      ? params.isActive === 'true' || params.isActive === true
      : undefined

    const where = {
      deletedAt: null,
      ...(search && {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
        ],
      }),
      ...(role && { role: role as 'ADMIN' | 'AGENCY' | 'USER' }),
      ...(isActive !== undefined && { isActive }),
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
          agency: {
            select: {
              id: true,
              name: true,
              slug: true,
              isVerified: true,
              isActive: true,
            },
          },
        },
      }),
    ])

    return { users, meta: buildPaginatedMeta(total, page, limit) }
  },

  /**
   * Paginated list of all agencies with owner user and booking/service counts.
   */
  async getAgencies(params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)
    const search = typeof params.search === 'string' ? params.search.trim() : undefined
    const isVerified = params.isVerified !== undefined
      ? params.isVerified === 'true' || params.isVerified === true
      : undefined
    const isActive = params.isActive !== undefined
      ? params.isActive === 'true' || params.isActive === true
      : undefined

    const where = {
      deletedAt: null,
      ...(search && {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
          { city: { contains: search } },
        ],
      }),
      ...(isVerified !== undefined && { isVerified }),
      ...(isActive !== undefined && { isActive }),
    }

    const [total, agencies] = await Promise.all([
      prisma.agency.count({ where }),
      prisma.agency.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              avatar: true,
              isActive: true,
            },
          },
          _count: {
            select: { bookings: true, services: true },
          },
        },
      }),
    ])

    return { agencies, meta: buildPaginatedMeta(total, page, limit) }
  },

  /**
   * Paginated list of all services with agency/category relations.
   */
  async getServices(params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)
    const search = typeof params.search === 'string' ? params.search.trim() : undefined
    const categoryId = params.categoryId ? Number(params.categoryId) : undefined

    const where = {
      deletedAt: null,
      ...(search && {
        OR: [
          { title: { contains: search } },
          { description: { contains: search } },
        ],
      }),
      ...(categoryId && { categoryId }),
    }

    const [total, services] = await Promise.all([
      prisma.service.count({ where }),
      prisma.service.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          agency: { select: { id: true, name: true, slug: true, logo: true } },
          category: { select: { id: true, name: true, slug: true, icon: true } },
        },
      }),
    ])

    return { services, meta: buildPaginatedMeta(total, page, limit) }
  },

  /**
   * Paginated list of all bookings with service/user/agency relations.
   * Supports optional status filter and createdAt date-range filter.
   */
  async getBookings(params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)
    const status = typeof params.status === 'string' ? params.status : undefined
    const dateFrom = typeof params.dateFrom === 'string' ? new Date(params.dateFrom) : undefined
    const dateTo = typeof params.dateTo === 'string' ? new Date(params.dateTo) : undefined

    const where = {
      ...(status && { status: status as 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED' }),
      ...((dateFrom || dateTo) && {
        createdAt: {
          ...(dateFrom && { gte: dateFrom }),
          ...(dateTo && { lte: dateTo }),
        },
      }),
    }

    const [total, bookings] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          service: { select: { id: true, title: true, thumbnail: true } },
          user: { select: { id: true, name: true, email: true, avatar: true } },
          agency: { select: { id: true, name: true, logo: true } },
        },
      }),
    ])

    return { bookings, meta: buildPaginatedMeta(total, page, limit) }
  },

  /**
   * Toggle a user's isActive flag.
   */
  async updateUserStatus(id: number, isActive: boolean) {
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user || user.deletedAt) {
      throw new Error('User not found')
    }

    return prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    })
  },

  /**
   * Paginated list of commissions with booking and agency relations.
   */
  async getCommissions(params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)
    const status = typeof params.status === 'string' ? params.status : undefined
    const agencyId = params.agencyId ? Number(params.agencyId) : undefined

    const where = {
      ...(status && { status: status as 'PENDING' | 'PAID' }),
      ...(agencyId && { agencyId }),
    }

    const [total, commissions] = await Promise.all([
      prisma.commission.count({ where }),
      prisma.commission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            select: {
              id: true,
              bookingNumber: true,
              status: true,
              totalAmount: true,
              currency: true,
              createdAt: true,
              user: { select: { id: true, name: true, email: true } },
            },
          },
          agency: {
            select: { id: true, name: true, slug: true, logo: true },
          },
        },
      }),
    ])

    return { commissions, meta: buildPaginatedMeta(total, page, limit) }
  },
}

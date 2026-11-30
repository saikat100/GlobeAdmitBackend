import { prisma } from '../config/database'
import { getPaginationParams, buildPaginatedMeta } from '../utils/pagination.util'

// ─── Chat Service ──────────────────────────────────────────────────────────────

export const ChatService = {

  /**
   * Find the existing chat for a booking or create one.
   * The booking must already exist and carry both userId and agencyId.
   */
  async getOrCreate(bookingId: number) {
    const existing = await prisma.chat.findUnique({
      where: { bookingId },
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            service: { select: { id: true, title: true, thumbnail: true } },
          },
        },
        agency: { select: { id: true, name: true, logo: true } },
      },
    })

    if (existing) return existing

    // Resolve booking to get userId / agencyId
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { userId: true, agencyId: true },
    })

    if (!booking) {
      throw new Error('Booking not found')
    }

    return prisma.chat.create({
      data: {
        bookingId,
        userId: booking.userId,
        agencyId: booking.agencyId,
        isActive: true,
      },
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            service: { select: { id: true, title: true, thumbnail: true } },
          },
        },
        agency: { select: { id: true, name: true, logo: true } },
      },
    })
  },

  /**
   * Send a message in a chat.
   */
  async sendMessage(
    chatId: number,
    senderId: number,
    senderType: 'USER' | 'AGENCY' | 'ADMIN',
    content: string,
    fileUrl?: string,
    fileType?: string,
  ) {
    // Verify the chat exists and is active
    const chat = await prisma.chat.findUnique({ where: { id: chatId } })
    if (!chat || !chat.isActive) {
      throw new Error('Chat not found or inactive')
    }

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          chatId,
          senderId,
          senderType,
          content,
          fileUrl: fileUrl ?? null,
          fileType: fileType ?? null,
          isRead: false,
        },
        include: {
          sender: { select: { id: true, name: true, avatar: true } },
        },
      }),
      // Touch the chat's updatedAt so queries ordered by last activity work
      prisma.chat.update({
        where: { id: chatId },
        data: { updatedAt: new Date() },
      }),
    ])

    return message
  },

  /**
   * Paginated message history for a chat.
   * Most-recent messages are returned first (use client-side reverse if needed).
   */
  async getMessages(chatId: number, params: Record<string, unknown>) {
    const { page, limit, skip } = getPaginationParams(params)

    const [total, messages] = await Promise.all([
      prisma.message.count({ where: { chatId } }),
      prisma.message.findMany({
        where: { chatId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          sender: { select: { id: true, name: true, avatar: true } },
        },
      }),
    ])

    return { messages, meta: buildPaginatedMeta(total, page, limit) }
  },

  /**
   * Mark all unread messages in a chat that were NOT sent by `userId` as read.
   * This represents the current user reading the conversation.
   */
  async markRead(chatId: number, userId: number) {
    const now = new Date()
    const result = await prisma.message.updateMany({
      where: {
        chatId,
        isRead: false,
        senderId: { not: userId },
      },
      data: {
        isRead: true,
        readAt: now,
      },
    })

    return { updatedCount: result.count }
  },

  /**
   * All chats for a client user.
   */
  async getUserChats(userId: number) {
    const chats = await prisma.chat.findMany({
      where: { userId, isActive: true },
      orderBy: { updatedAt: 'desc' },
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            service: { select: { id: true, title: true, thumbnail: true } },
          },
        },
        agency: { select: { id: true, name: true, logo: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            content: true,
            fileUrl: true,
            fileType: true,
            isRead: true,
            createdAt: true,
            senderType: true,
          },
        },
      },
    })

    type UserChatItem = typeof chats[number]
    return chats.map((chat: UserChatItem) => ({
      ...chat,
      lastMessage: chat.messages[0] ?? null,
      // Unread count: messages in this chat not sent by the user and not read
      unreadCount: undefined, // resolved separately if needed
      messages: undefined,
    }))
  },

  /**
   * All chats for an agency.
   */
  async getAgencyChats(agencyId: number) {
    const chats = await prisma.chat.findMany({
      where: { agencyId, isActive: true },
      orderBy: { updatedAt: 'desc' },
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            service: { select: { id: true, title: true, thumbnail: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            content: true,
            fileUrl: true,
            fileType: true,
            isRead: true,
            createdAt: true,
            senderType: true,
          },
        },
      },
    })

    type AgencyChatItem = typeof chats[number]
    return chats.map((chat: AgencyChatItem) => ({
      ...chat,
      lastMessage: chat.messages[0] ?? null,
      messages: undefined,
    }))
  },
}

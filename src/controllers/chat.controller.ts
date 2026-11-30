import { RequestHandler } from 'express'
import { ChatService } from '../services/chat.service'
import { ApiResponse } from '../utils/response.util'

// ─── Chat Controller ───────────────────────────────────────────────────────────

/**
 * POST /chat/booking/:bookingId
 * Get the existing chat for a booking, or create one.
 */
export const getOrCreateChat: RequestHandler = async (req, res): Promise<void> => {
  try {
    const bookingId = parseInt(req.params.bookingId as string, 10)
    if (isNaN(bookingId)) {
      ApiResponse.error(res, 'Invalid booking ID', 400)
      return
    }

    const chat = await ChatService.getOrCreate(bookingId)
    ApiResponse.success(res, chat, 'Chat retrieved successfully')
  } catch (error) {
    if (error instanceof Error && error.message === 'Booking not found') {
      ApiResponse.error(res, 'Booking not found', 404)
      return
    }
    ApiResponse.error(res, 'Failed to get or create chat', 500, error)
  }
}

/**
 * POST /chat/:chatId/messages
 * Send a message in a chat.
 * Body: { content, fileUrl?, fileType? }
 */
export const sendMessage: RequestHandler = async (req, res): Promise<void> => {
  try {
    const chatId = parseInt(req.params.chatId as string, 10)
    if (isNaN(chatId)) {
      ApiResponse.error(res, 'Invalid chat ID', 400)
      return
    }

    const senderId = req.user!.id
    const role = req.user!.role

    // Map JWT role to MessageSenderType enum
    let senderType: 'USER' | 'AGENCY' | 'ADMIN'
    if (role === 'ADMIN') {
      senderType = 'ADMIN'
    } else if (role === 'AGENCY') {
      senderType = 'AGENCY'
    } else {
      senderType = 'USER'
    }

    const { content, fileUrl, fileType } = req.body as {
      content: string
      fileUrl?: string
      fileType?: string
    }

    if (!content && !fileUrl) {
      ApiResponse.error(res, 'Message must have content or a file', 422)
      return
    }

    const message = await ChatService.sendMessage(chatId, senderId, senderType, content, fileUrl, fileType)
    ApiResponse.success(res, message, 'Message sent successfully', 201)
  } catch (error) {
    if (error instanceof Error && error.message === 'Chat not found or inactive') {
      ApiResponse.error(res, 'Chat not found or inactive', 404)
      return
    }
    ApiResponse.error(res, 'Failed to send message', 500, error)
  }
}

/**
 * GET /chat/:chatId/messages
 * Paginated message history.
 * Query: page, limit
 */
export const getMessages: RequestHandler = async (req, res): Promise<void> => {
  try {
    const chatId = parseInt(req.params.chatId as string, 10)
    if (isNaN(chatId)) {
      ApiResponse.error(res, 'Invalid chat ID', 400)
      return
    }

    const result = await ChatService.getMessages(chatId, req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.messages,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Messages retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve messages', 500, error)
  }
}

/**
 * PATCH /chat/:chatId/read
 * Mark all messages not sent by the current user as read.
 */
export const markRead: RequestHandler = async (req, res): Promise<void> => {
  try {
    const chatId = parseInt(req.params.chatId as string, 10)
    if (isNaN(chatId)) {
      ApiResponse.error(res, 'Invalid chat ID', 400)
      return
    }

    const result = await ChatService.markRead(chatId, req.user!.id)
    ApiResponse.success(res, result, 'Messages marked as read')
  } catch (error) {
    ApiResponse.error(res, 'Failed to mark messages as read', 500, error)
  }
}

/**
 * GET /chat/my
 * All chats for the currently authenticated user (client).
 */
export const getUserChats: RequestHandler = async (req, res): Promise<void> => {
  try {
    const chats = await ChatService.getUserChats(req.user!.id)
    ApiResponse.success(res, chats, 'Chats retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve chats', 500, error)
  }
}

/**
 * GET /chat/agency
 * All chats for the authenticated agency user.
 */
export const getAgencyChats: RequestHandler = async (req, res): Promise<void> => {
  try {
    const agencyId = req.user!.agencyId
    if (!agencyId) {
      ApiResponse.error(res, 'Agency not found for this user', 400)
      return
    }

    const chats = await ChatService.getAgencyChats(agencyId)
    ApiResponse.success(res, chats, 'Agency chats retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve agency chats', 500, error)
  }
}

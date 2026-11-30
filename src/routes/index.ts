import { Router } from 'express'

import authRoutes from './auth.routes'
import userRoutes from './user.routes'
import agencyRoutes from './agency.routes'
import serviceRoutes from './service.routes'
import categoryRoutes from './category.routes'
import bookingRoutes from './booking.routes'
import paymentRoutes from './payment.routes'
import reviewRoutes from './review.routes'
import notificationRoutes from './notification.routes'
import adminRoutes from './admin.routes'
import chatRoutes from './chat.routes'
import documentRoutes from './document.routes'
import blogRoutes from './blog.routes'
import bannerRoutes from './banner.routes'
import uploadRoutes from './upload.routes'

const router = Router()

router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/agencies', agencyRoutes)
router.use('/services', serviceRoutes)
router.use('/categories', categoryRoutes)
router.use('/bookings', bookingRoutes)
router.use('/payments', paymentRoutes)
router.use('/reviews', reviewRoutes)
router.use('/notifications', notificationRoutes)
router.use('/admin', adminRoutes)
router.use('/chats', chatRoutes)
router.use('/documents', documentRoutes)
router.use('/blogs', blogRoutes)
router.use('/banners', bannerRoutes)
router.use('/uploads', uploadRoutes)

export default router

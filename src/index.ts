import http from 'http'

import app from './app'
import { config } from './config/env'
import { connectDB, prisma } from './config/database'
import { logger } from './utils/logger.util'

let server: http.Server

// ─── Graceful Shutdown ─────────────────────────────────────────────────────────
const shutdown = async (signal: string): Promise<void> => {
  logger.info(`Received ${signal}. Shutting down gracefully...`)

  server.close(async () => {
    logger.info('HTTP server closed.')

    try {
      await prisma.$disconnect()
      logger.info('Database disconnected.')
    } catch (err) {
      logger.error('Error disconnecting from database during shutdown', err)
    }

    process.exit(0)
  })

  // Force exit if graceful shutdown takes too long
  setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing exit.')
    process.exit(1)
  }, 10_000)
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

// ─── Unhandled Rejections & Exceptions ────────────────────────────────────────
process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled Promise Rejection', { reason })
  // Allow the process to exit naturally after logging
  process.exit(1)
})

process.on('uncaughtException', (err: Error) => {
  logger.error('Uncaught Exception', { message: err.message, stack: err.stack })
  process.exit(1)
})

// ─── Server Bootstrap ─────────────────────────────────────────────────────────
const start = async (): Promise<void> => {
  try {
    await connectDB()
    logger.info('Database connected')

    server = app.listen(config.port, () => {
      logger.info(
        `Server running on port ${config.port} [${config.nodeEnv}]`,
      )
    })

    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        logger.error(`Port ${config.port} is already in use.`)
      } else {
        logger.error('HTTP server error', err)
      }
      process.exit(1)
    })
  } catch (err) {
    logger.error('Startup failed', err)
    process.exit(1)
  }
}

start()

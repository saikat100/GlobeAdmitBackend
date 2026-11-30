import { PrismaClient } from '@prisma/client'

// Development-safe singleton using globalThis to prevent multiple instances
// during hot-reloads (e.g., ts-node-dev / nodemon)
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined
}

export const prisma: PrismaClient =
  globalThis.__prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'info', 'warn', 'error']
        : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma
}

export const connectDB = async (): Promise<void> => {
  await prisma.$connect()
  console.log('Database connected successfully')
}

export const disconnectDB = async (): Promise<void> => {
  await prisma.$disconnect()
  console.log('Database disconnected')
}

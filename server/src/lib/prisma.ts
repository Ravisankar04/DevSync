import { PrismaClient } from '@prisma/client';
import { isDbConfigured } from '../config/env.js';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export async function assertDb(): Promise<void> {
  if (!isDbConfigured) {
    throw Object.assign(new Error('DATABASE_URL is not configured'), {
      status: 503,
      code: 'DB_NOT_CONFIGURED',
    });
  }
}

import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const dbEnvStatus = {
  hasPooled: Boolean(process.env.DATABASE_URL_POOLED?.trim()),
  hasPostgresPrisma: Boolean(process.env.POSTGRES_PRISMA_URL?.trim()),
  hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
  hasPostgresUrl: Boolean(process.env.POSTGRES_URL?.trim()),
  hasPrismaDatabaseUrl: Boolean(process.env.PRISMA_DATABASE_URL?.trim()),
};

export const hasDatabaseConfig = Object.values(dbEnvStatus).some(Boolean);

function resolveDatabaseUrl(): string | undefined {
  const candidates = [
    process.env.DATABASE_URL_POOLED,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.PRISMA_DATABASE_URL,
  ];

  const raw = candidates.find((v) => typeof v === 'string' && v.trim().length > 0);
  if (!raw) return undefined;

  const cleaned = raw.trim().replace(/^["']|["']$/g, '');
  try {
    const url = new URL(cleaned);
    if (url.hostname.includes('pooled.') && !url.searchParams.has('pgbouncer')) {
      url.searchParams.set('pgbouncer', 'true');
    }
    if (!url.searchParams.has('connection_limit')) {
      url.searchParams.set('connection_limit', process.env.VERCEL ? '5' : '15');
    }
    if (!url.searchParams.has('pool_timeout')) {
      url.searchParams.set('pool_timeout', '20');
    }
    if (!url.searchParams.has('connect_timeout')) {
      url.searchParams.set('connect_timeout', '15');
    }
    return url.toString();
  } catch {
    return cleaned;
  }
}

const resolvedDbUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: resolvedDbUrl ? { db: { url: resolvedDbUrl } } : undefined,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

globalForPrisma.prisma = prisma;

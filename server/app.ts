import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { dbEnvStatus, hasDatabaseConfig, prisma } from './prisma.js';
import {
  ALLOWED_CATEGORIES,
  ALLOWED_ENVS,
  ALLOWED_EXPOSURES,
  ALLOWED_SEVERITIES,
  ALLOWED_STATUSES,
  ALLOWED_TIERS,
  buildClearSessionCookie,
  buildSessionCookie,
  checkLoginRateLimit,
  checkWriteRateLimit,
  clampText,
  generateSessionToken,
  hashPassword,
  isStrongPassword,
  isValidDomain,
  parseCookies,
  SESSION_COOKIE_NAME,
  sha256,
  verifyPassword,
} from './security.js';
import { detectTechStack } from './techDetect.js';

export interface AuthenticatedOperator {
  id: string;
  callsign: 'GHZR' | 'Vroo' | 'Wony';
  positionTier: 'Leader' | 'Management';
  role: string;
}

interface AuthedRequest extends Request {
  operator?: AuthenticatedOperator;
  sessionTokenHash?: string;
}

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

const IS_PRODUCTION = Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';

const ALLOWED_ORIGINS = new Set<string>(
  IS_PRODUCTION
    ? ['https://hunters-bice.vercel.app']
    : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3001']
);

if (process.env.VERCEL_URL) {
  ALLOWED_ORIGINS.add(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  ALLOWED_ORIGINS.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}
if (process.env.PUBLIC_APP_URL) {
  ALLOWED_ORIGINS.add(process.env.PUBLIC_APP_URL.replace(/\/$/, ''));
}

app.use(
  cors((req, callback) => {
    const origin = req.get('origin');
    const proto = isSecureRequest(req) ? 'https' : 'http';
    const sameOrigins = new Set<string>();
    const host = req.get('host');
    const forwardedHost = req.get('x-forwarded-host');
    if (host) {
      sameOrigins.add(`https://${host}`);
      if (!IS_PRODUCTION) {
        sameOrigins.add(`${proto}://${host}`);
        sameOrigins.add(`http://${host}`);
      }
    }
    if (forwardedHost) {
      for (const h of forwardedHost.split(',')) {
        const cleanHost = h.trim();
        if (cleanHost) {
          sameOrigins.add(`https://${cleanHost}`);
          if (!IS_PRODUCTION) {
            sameOrigins.add(`${proto}://${cleanHost}`);
          }
        }
      }
    }

    if (!origin || ALLOWED_ORIGINS.has(origin) || sameOrigins.has(origin)) {
      callback(null, { origin: true, credentials: true });
      return;
    }
    callback(new Error('CORS_ORIGIN_FORBIDDEN'));
  })
);

// Security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use(express.json({ limit: '512kb' }));

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function isSecureRequest(req: Request): boolean {
  return req.secure || req.get('x-forwarded-proto') === 'https';
}

// CSRF protection & mutation rate limiting for all mutating API calls
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }

  const csrfHeader = req.get('x-requested-with');
  if (csrfHeader !== 'HUNTERS-Client') {
    res.status(403).json({ error: 'CSRF guard: missing required client header' });
    return;
  }

  const writeRate = checkWriteRateLimit(getClientIp(req));
  if (!writeRate.allowed) {
    res.setHeader('Retry-After', String(writeRate.retryAfterSec));
    res.status(429).json({
      error: `Write rate limit exceeded. Retry in ${writeRate.retryAfterSec}s.`,
    });
    return;
  }

  next();
});

function isTransientDbError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message ?? '') : '';
  return (
    code === 'P2024' ||
    code === 'P1001' ||
    code === 'P1008' ||
    code === 'P1017' ||
    msg.includes('connection pool') ||
    msg.includes('Timed out fetching')
  );
}

async function withDbRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < retries && isTransientDbError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function attachSession(req: AuthedRequest, _res: Response, next: NextFunction) {
  if (req.path === '/health' || req.path === '/state' || req.path === '/auth/login') {
    next();
    return;
  }

  try {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE_NAME];
    if (!token) {
      next();
      return;
    }

    const tokenHash = sha256(token);
    const dbSession = await prisma.operatorSession.findUnique({
      where: { tokenHash },
      include: { operator: true },
    });

    if (
      !dbSession ||
      dbSession.revokedAt !== null ||
      dbSession.expiresAt.getTime() <= Date.now()
    ) {
      next();
      return;
    }

    req.sessionTokenHash = tokenHash;
    req.operator = {
      id: dbSession.operator.id,
      callsign: dbSession.operator.callsign as AuthenticatedOperator['callsign'],
      positionTier: dbSession.operator.positionTier as AuthenticatedOperator['positionTier'],
      role: dbSession.operator.role,
    };
    next();
  } catch (err) {
    console.error('Session verification error:', err);
    next();
  }
}

app.use('/api', attachSession);

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.operator) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

function requireLeader(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.operator) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (req.operator.positionTier !== 'Leader' || req.operator.callsign !== 'GHZR') {
    res.status(403).json({ error: 'Forbidden: GHZR Leader privilege required' });
    return;
  }
  next();
}

async function writeAuditLog(
  action: string,
  actor: string,
  ipAddress: string,
  detail: string
) {
  try {
    await prisma.auditLog.create({
      data: { action, actor, ipAddress, detail },
    });
  } catch (err) {
    console.error('AuditLog write error:', err);
  }
}

function formatRelativeTime(date: Date): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

function serializeActivity(row: {
  id: string;
  type: string;
  hunter: string;
  findingId: string | null;
  title: string;
  targetDomain: string | null;
  severity: string | null;
  status: string | null;
  createdAt: Date;
}) {
  return {
    id: row.id,
    type: row.type,
    hunter: row.hunter,
    findingId: row.findingId ?? undefined,
    title: row.title,
    targetDomain: row.targetDomain ?? undefined,
    severity: row.severity ?? undefined,
    status: row.status ?? undefined,
    timestamp: formatRelativeTime(row.createdAt),
    isFresh: false,
  };
}

async function generateNextServerId(): Promise<string> {
  const rows = await prisma.scopeServer.findMany({ select: { id: true } });
  const maxNum = rows.reduce((max, r) => {
    const m = r.id.match(/(\d+)$/);
    return Math.max(max, m ? Number(m[1]) : 0);
  }, 0);
  return `SRV-${String(Math.max(rows.length + 1, maxNum + 1)).padStart(2, '0')}`;
}

async function generateNextFindingId(): Promise<string> {
  const rows = await prisma.vulnerability.findMany({ select: { id: true } });
  const maxNum = rows.reduce((max, r) => {
    const m = r.id.match(/(\d+)$/);
    return Math.max(max, m ? Number(m[1]) : 0);
  }, 0);
  return `HNT-2026-${String(Math.max(rows.length + 1, maxNum + 1)).padStart(3, '0')}`;
}

app.get('/api/health', async (_req: Request, res: Response) => {
  if (!hasDatabaseConfig) {
    res.status(500).json({
      ok: false,
      database: 'error',
      code: 'MISSING_DB_ENV',
      envConfigured: dbEnvStatus,
    });
    return;
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, database: 'connected' });
  } catch (err) {
    console.error('Healthcheck error:', err);
    const safeName =
      err && typeof err === 'object' && 'name' in err
        ? String((err as { name?: unknown }).name ?? 'Error')
        : 'Error';
    const rawCode =
      err && typeof err === 'object' && 'code' in err
        ? (err as { code?: unknown }).code
        : err && typeof err === 'object' && 'errorCode' in err
          ? (err as { errorCode?: unknown }).errorCode
          : undefined;
    const safeCode = rawCode ? String(rawCode) : undefined;

    res.status(500).json({
      ok: false,
      database: 'error',
      name: safeName,
      code: safeCode,
      envConfigured: dbEnvStatus,
    });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({
      error: `Too many login attempts. Retry in ${rate.retryAfterSec}s.`,
    });
    return;
  }

  if (!hasDatabaseConfig) {
    res.status(503).json({
      error: 'Database environment variables are not configured on the server',
    });
    return;
  }

  try {
    const parsedBody =
      typeof req.body === 'string'
        ? (JSON.parse(req.body) as Record<string, unknown>)
        : ((req.body ?? {}) as Record<string, unknown>);
    const body = parsedBody as {
      identifier?: string;
      password?: string;
      remember?: boolean;
    };

    const cleanId = clampText(body.identifier, 120).toLowerCase();
    const plainPassword = typeof body.password === 'string' ? body.password : '';

    if (!cleanId || !plainPassword) {
      res.status(400).json({ error: 'Operator identifier and password are required' });
      return;
    }

    const operator = await withDbRetry(() =>
      prisma.operator.findFirst({
        where: {
          OR: [
            { email: cleanId },
            { callsign: { equals: cleanId, mode: 'insensitive' } },
          ],
        },
      })
    );

    if (operator?.lockedUntil && operator.lockedUntil.getTime() > Date.now()) {
      const waitMin = Math.ceil((operator.lockedUntil.getTime() - Date.now()) / 60000);
      await writeAuditLog(
        'LOGIN_LOCKED',
        operator.callsign,
        ip,
        `Locked login attempt (${waitMin}m remaining)`
      );
      res.status(423).json({
        error: `Account temporarily locked due to failed attempts. Try again in ${waitMin}m.`,
      });
      return;
    }

    const isPasswordValid = verifyPassword(plainPassword, operator?.passwordHash);

    if (!operator || !isPasswordValid) {
      if (operator) {
        const nextFail = operator.failedLoginCount + 1;
        const shouldLock = nextFail >= 5;
        await prisma.operator.update({
          where: { id: operator.id },
          data: {
            failedLoginCount: nextFail,
            lockedUntil: shouldLock ? new Date(Date.now() + 15 * 60 * 1000) : null,
          },
        });
        await writeAuditLog(
          shouldLock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
          operator.callsign,
          ip,
          `Failed authentication (${nextFail}/5)`
        );
      } else {
        await writeAuditLog('LOGIN_FAILED', cleanId, ip, 'Unknown operator identifier');
      }

      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const rawToken = generateSessionToken();
    const tokenHash = sha256(rawToken);
    const maxAgeSec = body.remember ? 7 * 24 * 60 * 60 : 8 * 60 * 60;
    const expiresAt = new Date(Date.now() + maxAgeSec * 1000);

    await withDbRetry(() =>
      prisma.operatorSession.create({
        data: {
          tokenHash,
          operatorId: operator.id,
          ipAddress: ip,
          userAgent: clampText(req.get('user-agent'), 240, 'unknown'),
          expiresAt,
        },
      })
    );

    await withDbRetry(() =>
      prisma.operator.update({
        where: { id: operator.id },
        data: {
          failedLoginCount: 0,
          lockedUntil: null,
          lastLoginAt: new Date(),
        },
      })
    );

    // Best-effort telemetry & expired-session cleanup (never fail sign-in on non-essential writes)
    try {
      await prisma.operatorSession.deleteMany({
        where: { expiresAt: { lte: new Date() } },
      });
      await prisma.activityEvent.create({
        data: {
          id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          type: 'system',
          hunter: operator.callsign,
          title: `${operator.callsign} (${operator.positionTier}) authenticated`,
        },
      });
      await writeAuditLog(
        'LOGIN_SUCCESS',
        operator.callsign,
        ip,
        `Session created (${operator.positionTier})`
      );
      invalidateStateCache();
    } catch (telemetryErr) {
      console.warn('Non-fatal post-login telemetry warning:', telemetryErr);
    }

    res.setHeader('Set-Cookie', buildSessionCookie(rawToken, maxAgeSec, isSecureRequest(req)));
    res.json({
      operator: {
        hunter: operator.callsign,
        positionTier: operator.positionTier,
        role: operator.role,
      },
    });
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    if (isTransientDbError(err)) {
      res.status(503).json({ error: 'Database connection busy, please retry in a moment' });
      return;
    }
    res.status(500).json({ error: 'Authentication service error' });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req: AuthedRequest, res: Response) => {
  const ip = getClientIp(req);
  try {
    const body = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };

    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !isStrongPassword(newPassword)) {
      res.status(400).json({
        error:
          'New password must be at least 16 chars and include uppercase, lowercase, number, and symbol.',
      });
      return;
    }

    const operator = await prisma.operator.findUnique({
      where: { id: req.operator!.id },
    });

    if (!operator || !verifyPassword(currentPassword, operator.passwordHash)) {
      res.status(401).json({ error: 'Current password verification failed' });
      return;
    }

    const nextHash = hashPassword(newPassword);

    await prisma.$transaction([
      prisma.operator.update({
        where: { id: operator.id },
        data: { passwordHash: nextHash },
      }),
      prisma.operatorSession.updateMany({
        where: {
          operatorId: operator.id,
          revokedAt: null,
          ...(req.sessionTokenHash ? { NOT: { tokenHash: req.sessionTokenHash } } : {}),
        },
        data: { revokedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          action: 'PASSWORD_CHANGED',
          actor: operator.callsign,
          ipAddress: ip,
          detail: 'Rotated operator password & revoked other active sessions',
        },
      }),
    ]);

    res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/auth/change-password error:', err);
    res.status(500).json({ error: 'Failed to update password' });
  }
});

app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
  if (!req.operator) {
    res.json({ authenticated: false, operator: null });
    return;
  }
  res.json({
    authenticated: true,
    operator: {
      hunter: req.operator.callsign,
      positionTier: req.operator.positionTier,
      role: req.operator.role,
    },
  });
});

app.post('/api/auth/logout', async (req: AuthedRequest, res: Response) => {
  const ip = getClientIp(req);
  try {
    if (req.sessionTokenHash) {
      await prisma.operatorSession.updateMany({
        where: { tokenHash: req.sessionTokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    if (req.operator) {
      await writeAuditLog('LOGOUT', req.operator.callsign, ip, 'Session revoked');
    }
  } catch (err) {
    console.error('Logout error:', err);
  }
  res.setHeader('Set-Cookie', buildClearSessionCookie(isSecureRequest(req)));
  res.json({ ok: true });
});

app.get('/api/audit', requireLeader, async (_req: AuthedRequest, res: Response) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json({
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        actor: l.actor,
        ipAddress: l.ipAddress ?? 'unknown',
        detail: l.detail,
        timestamp: formatRelativeTime(l.createdAt),
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error('GET /api/audit error:', err);
    res.status(500).json({ error: 'Failed to load audit logs' });
  }
});

interface StatePayload {
  scopeServers: Array<{
    id: string;
    domain: string;
    displayName: string;
    ipOrNode: string;
    environment: string;
    exposure: string;
    criticalityTier: string;
    techStack: string[];
    addedBy: 'GHZR';
    createdAt: string;
  }>;
  findings: Array<{
    id: string;
    title: string;
    targetDomain: string;
    endpoint: string;
    severity: string;
    cvssScore: number;
    cvssVector: string;
    cwe: string;
    category: string;
    status: string;
    hunter: string;
    discoveredAt: string;
    summary: string;
    impact: string;
    pocRequest: string;
    remediation: string[];
  }>;
  activityFeed: ReturnType<typeof serializeActivity>[];
}

const STATE_CACHE_TTL_MS = 2500;
let stateCache: { data: StatePayload; expiresAt: number } | null = null;
let stateInFlight: Promise<StatePayload> | null = null;

function invalidateStateCache() {
  stateCache = null;
}

async function loadStatePayload(): Promise<StatePayload> {
  const now = Date.now();
  if (stateCache && stateCache.expiresAt > now) {
    return stateCache.data;
  }

  if (stateInFlight) {
    return stateInFlight;
  }

  stateInFlight = (async () => {
    const servers = await prisma.scopeServer.findMany({ orderBy: { createdAt: 'desc' } });
    const findings = await prisma.vulnerability.findMany({ orderBy: { createdAt: 'desc' } });
    const activities = await prisma.activityEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const data: StatePayload = {
      scopeServers: servers.map((s) => ({
        id: s.id,
        domain: s.domain,
        displayName: s.displayName,
        ipOrNode: s.ipOrNode,
        environment: s.environment,
        exposure: s.exposure,
        criticalityTier: s.criticalityTier,
        techStack: s.techStack,
        addedBy: 'GHZR',
        createdAt: s.createdAt.toISOString().slice(0, 10),
      })),
      findings: findings.map((f) => ({
        id: f.id,
        title: f.title,
        targetDomain: f.targetDomain,
        endpoint: f.endpoint,
        severity: f.severity,
        cvssScore: f.cvssScore,
        cvssVector: f.cvssVector,
        cwe: f.cwe,
        category: f.category,
        status: f.status,
        hunter: f.hunter,
        discoveredAt: f.discoveredAt,
        summary: f.summary,
        impact: f.impact,
        pocRequest: f.pocRequest,
        remediation: f.remediation,
      })),
      activityFeed: activities.map(serializeActivity),
    };

    stateCache = { data, expiresAt: Date.now() + STATE_CACHE_TTL_MS };
    return data;
  })().finally(() => {
    stateInFlight = null;
  });

  return stateInFlight;
}

app.get('/api/state', async (_req: Request, res: Response) => {
  try {
    const payload = await loadStatePayload();
    res.json(payload);
  } catch (err) {
    console.error('GET /api/state error:', err);
    if (stateCache) {
      res.json(stateCache.data);
      return;
    }
    res.status(500).json({ error: 'Failed to load database state' });
  }
});

app.post('/api/scopes/detect-tech', requireLeader, async (req: AuthedRequest, res: Response) => {
  try {
    const body = req.body as { domain?: unknown };
    const cleanDomain = clampText(body.domain, 180)
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (!isValidDomain(cleanDomain)) {
      res.status(400).json({ error: 'Invalid domain hostname format' });
      return;
    }

    const detected = await detectTechStack(cleanDomain);
    res.json(detected);
  } catch (err) {
    if (err instanceof Error && err.message === 'SSRF_BLOCKED_TARGET') {
      res.status(400).json({
        error: 'Blocked target: domain resolves to private, loopback, or reserved IP space',
      });
      return;
    }
    if (err instanceof Error && err.message === 'INVALID_DOMAIN') {
      res.status(400).json({ error: 'Invalid domain hostname format' });
      return;
    }
    console.error('POST /api/scopes/detect-tech error:', err);
    res.status(500).json({ error: 'Failed to detect target tech stack' });
  }
});

app.post('/api/scopes', requireLeader, async (req: AuthedRequest, res: Response) => {
  const ip = getClientIp(req);
  try {
    const body = req.body as Record<string, unknown>;
    const cleanDomain = clampText(body.domain, 180)
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (!isValidDomain(cleanDomain)) {
      res.status(400).json({ error: 'Invalid domain hostname format' });
      return;
    }

    const existing = await prisma.scopeServer.findUnique({
      where: { domain: cleanDomain },
    });
    if (existing) {
      res.status(409).json({ error: `Server ${cleanDomain} already exists in scope` });
      return;
    }

    const environment = ALLOWED_ENVS.has(String(body.environment))
      ? String(body.environment)
      : 'Production';
    const exposure = ALLOWED_EXPOSURES.has(String(body.exposure))
      ? String(body.exposure)
      : 'Public Internet';
    const criticalityTier = ALLOWED_TIERS.has(String(body.criticalityTier))
      ? String(body.criticalityTier)
      : 'Tier-0 Core';

    let techStack = Array.isArray(body.techStack)
      ? body.techStack.map((t) => clampText(t, 40)).filter(Boolean).slice(0, 12)
      : [];

    let ipOrNode = clampText(body.ipOrNode, 64, '');

    if (techStack.length === 0 || !ipOrNode || ipOrNode === 'AUTO-DETECT') {
      try {
        const auto = await detectTechStack(cleanDomain);
        if (techStack.length === 0) {
          techStack = auto.techStack;
        }
        if (!ipOrNode || ipOrNode === 'AUTO-DETECT') {
          ipOrNode = auto.ipOrNode;
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'SSRF_BLOCKED_TARGET') {
          res.status(400).json({
            error: 'Blocked target: domain resolves to private, loopback, or reserved IP space',
          });
          return;
        }
        if (techStack.length === 0) {
          techStack = ['Public Host', 'HTTPS'];
        }
      }
    }

    if (!ipOrNode) {
      ipOrNode = 'EDGE-NODE-01';
    }

    const serverId = await generateNextServerId();

    const [server, activity] = await prisma.$transaction([
      prisma.scopeServer.create({
        data: {
          id: serverId,
          domain: cleanDomain,
          displayName: clampText(body.displayName, 120, cleanDomain),
          ipOrNode,
          environment,
          exposure,
          criticalityTier,
          techStack,
          addedBy: 'GHZR',
        },
      }),
      prisma.activityEvent.create({
        data: {
          id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          type: 'scope-change',
          hunter: 'GHZR',
          title: `Deployed scope server ${cleanDomain}`,
          targetDomain: cleanDomain,
        },
      }),
      prisma.auditLog.create({
        data: {
          action: 'SCOPE_CREATE',
          actor: req.operator!.callsign,
          ipAddress: ip,
          detail: `Added scope server ${cleanDomain} (${criticalityTier})`,
        },
      }),
    ]);

    invalidateStateCache();
    res.status(201).json({
      server: {
        id: server.id,
        domain: server.domain,
        displayName: server.displayName,
        ipOrNode: server.ipOrNode,
        environment: server.environment,
        exposure: server.exposure,
        criticalityTier: server.criticalityTier,
        techStack: server.techStack,
        addedBy: 'GHZR',
        createdAt: server.createdAt.toISOString().slice(0, 10),
      },
      activity: { ...serializeActivity(activity), isFresh: true },
    });
  } catch (err) {
    console.error('POST /api/scopes error:', err);
    res.status(500).json({ error: 'Failed to create scope server' });
  }
});

app.post(
  '/api/scopes/:domain/rescan',
  requireLeader,
  async (req: AuthedRequest, res: Response) => {
    const ip = getClientIp(req);
    try {
      const domain = decodeURIComponent(String(req.params.domain ?? ''))
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/.*$/, '');

      if (!isValidDomain(domain)) {
        res.status(400).json({ error: 'Invalid domain parameter' });
        return;
      }

      const existing = await prisma.scopeServer.findUnique({ where: { domain } });
      if (!existing) {
        res.status(404).json({ error: `Scope server ${domain} not found` });
        return;
      }

      const detected = await detectTechStack(domain);

      const [updated, activity] = await prisma.$transaction([
        prisma.scopeServer.update({
          where: { domain },
          data: {
            techStack: detected.techStack,
            ipOrNode: detected.ipOrNode || existing.ipOrNode,
          },
        }),
        prisma.activityEvent.create({
          data: {
            id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            type: 'scope-change',
            hunter: 'GHZR',
            title: `Auto-detected tech stack for ${domain}`,
            targetDomain: domain,
          },
        }),
        prisma.auditLog.create({
          data: {
            action: 'SCOPE_RESCAN',
            actor: req.operator!.callsign,
            ipAddress: ip,
            detail: `Re-scanned tech stack for ${domain}: ${detected.techStack.join(', ')}`,
          },
        }),
      ]);

      invalidateStateCache();
      res.json({
        server: {
          id: updated.id,
          domain: updated.domain,
          displayName: updated.displayName,
          ipOrNode: updated.ipOrNode,
          environment: updated.environment,
          exposure: updated.exposure,
          criticalityTier: updated.criticalityTier,
          techStack: updated.techStack,
          addedBy: 'GHZR',
          createdAt: updated.createdAt.toISOString().slice(0, 10),
        },
        activity: { ...serializeActivity(activity), isFresh: true },
        detected,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'SSRF_BLOCKED_TARGET') {
        res.status(400).json({
          error: 'Blocked target: domain resolves to private, loopback, or reserved IP space',
        });
        return;
      }
      if (err instanceof Error && err.message === 'INVALID_DOMAIN') {
        res.status(400).json({ error: 'Invalid domain parameter' });
        return;
      }
      console.error('POST /api/scopes/:domain/rescan error:', err);
      res.status(500).json({ error: 'Failed to re-scan target tech stack' });
    }
  }
);

app.delete(
  '/api/scopes/:domain',
  requireLeader,
  async (req: AuthedRequest, res: Response) => {
    const ip = getClientIp(req);
    try {
      const domain = decodeURIComponent(String(req.params.domain ?? '')).trim().toLowerCase();
      if (!isValidDomain(domain)) {
        res.status(400).json({ error: 'Invalid domain parameter' });
        return;
      }

      await prisma.$transaction([
        prisma.scopeServer.deleteMany({ where: { domain } }),
        prisma.auditLog.create({
          data: {
            action: 'SCOPE_DELETE',
            actor: req.operator!.callsign,
            ipAddress: ip,
            detail: `Removed scope server ${domain}`,
          },
        }),
      ]);

      invalidateStateCache();
      res.json({ ok: true });
    } catch (err) {
      console.error('DELETE /api/scopes error:', err);
      res.status(500).json({ error: 'Failed to remove scope server' });
    }
  }
);

app.post('/api/findings', requireAuth, async (req: AuthedRequest, res: Response) => {
  const ip = getClientIp(req);
  try {
    const body = req.body as Record<string, unknown>;
    const title = clampText(body.title, 220);
    const targetDomain = clampText(body.targetDomain, 180).toLowerCase();

    if (!title || !isValidDomain(targetDomain)) {
      res.status(400).json({ error: 'Valid title and targetDomain are required' });
      return;
    }

    const scopedServer = await prisma.scopeServer.findUnique({
      where: { domain: targetDomain },
    });
    if (!scopedServer) {
      res.status(400).json({ error: `Target ${targetDomain} is not in GHZR scope` });
      return;
    }

    const severity = ALLOWED_SEVERITIES.has(String(body.severity))
      ? String(body.severity)
      : 'High';
    const category = ALLOWED_CATEGORIES.has(String(body.category))
      ? String(body.category)
      : 'IDOR / BOLA';
    const cvssScore = Math.min(10, Math.max(0.1, Number(body.cvssScore) || 7.5));
    const findingId = await generateNextFindingId();
    // Enforce server-verified operator identity (prevents reporter spoofing)
    const verifiedHunter = req.operator!.callsign;

    const remediation = Array.isArray(body.remediation)
      ? body.remediation.map((r) => clampText(r, 300)).filter(Boolean).slice(0, 10)
      : [];

    const [finding, activity] = await prisma.$transaction([
      prisma.vulnerability.create({
        data: {
          id: findingId,
          title,
          targetDomain,
          endpoint: clampText(body.endpoint, 240, '/'),
          severity,
          cvssScore: Number(cvssScore.toFixed(1)),
          cvssVector: clampText(
            body.cvssVector,
            100,
            'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N'
          ),
          cwe: clampText(body.cwe, 32, 'CWE-200'),
          category,
          status: 'Open',
          hunter: verifiedHunter,
          discoveredAt: new Date().toISOString().slice(0, 10),
          summary: clampText(body.summary, 2500),
          impact: clampText(body.impact, 1500),
          pocRequest: clampText(body.pocRequest, 4000),
          remediation,
        },
      }),
      prisma.activityEvent.create({
        data: {
          id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          type: 'new-report',
          hunter: verifiedHunter,
          findingId,
          title,
          targetDomain,
          severity,
          status: 'Open',
        },
      }),
      prisma.auditLog.create({
        data: {
          action: 'FINDING_CREATE',
          actor: verifiedHunter,
          ipAddress: ip,
          detail: `Submitted ${findingId} (${severity}) on ${targetDomain}`,
        },
      }),
    ]);

    invalidateStateCache();
    res.status(201).json({
      finding: {
        id: finding.id,
        title: finding.title,
        targetDomain: finding.targetDomain,
        endpoint: finding.endpoint,
        severity: finding.severity,
        cvssScore: finding.cvssScore,
        cvssVector: finding.cvssVector,
        cwe: finding.cwe,
        category: finding.category,
        status: finding.status,
        hunter: finding.hunter,
        discoveredAt: finding.discoveredAt,
        summary: finding.summary,
        impact: finding.impact,
        pocRequest: finding.pocRequest,
        remediation: finding.remediation,
      },
      activity: { ...serializeActivity(activity), isFresh: true },
    });
  } catch (err) {
    console.error('POST /api/findings error:', err);
    res.status(500).json({ error: 'Failed to create finding' });
  }
});

app.patch(
  '/api/findings/:id/status',
  requireAuth,
  async (req: AuthedRequest, res: Response) => {
    const ip = getClientIp(req);
    try {
      const id = clampText(req.params.id, 40);
      const status = String((req.body as { status?: unknown }).status ?? '');
      if (!id || !ALLOWED_STATUSES.has(status)) {
        res.status(400).json({ error: 'Invalid finding id or status' });
        return;
      }

      const updated = await prisma.vulnerability.update({
        where: { id },
        data: { status },
      });

      const [activity] = await prisma.$transaction([
        prisma.activityEvent.create({
          data: {
            id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            type: 'status-change',
            hunter: req.operator!.callsign,
            findingId: updated.id,
            title: `${updated.id} status updated to ${status}`,
            targetDomain: updated.targetDomain,
            severity: updated.severity,
            status,
          },
        }),
        prisma.auditLog.create({
          data: {
            action: 'FINDING_STATUS_UPDATE',
            actor: req.operator!.callsign,
            ipAddress: ip,
            detail: `Updated ${updated.id} status -> ${status}`,
          },
        }),
      ]);

      invalidateStateCache();
      res.json({
        finding: updated,
        activity: { ...serializeActivity(activity), isFresh: true },
      });
    } catch (err) {
      console.error('PATCH /api/findings/:id/status error:', err);
      res.status(500).json({ error: 'Failed to update finding status' });
    }
  }
);

app.delete('/api/reset', requireLeader, async (req: AuthedRequest, res: Response) => {
  const ip = getClientIp(req);
  try {
    await prisma.$transaction([
      prisma.activityEvent.deleteMany(),
      prisma.vulnerability.deleteMany(),
      prisma.scopeServer.deleteMany(),
      prisma.auditLog.create({
        data: {
          action: 'DB_RESET',
          actor: req.operator!.callsign,
          ipAddress: ip,
          detail: 'Cleared all scopes, findings, and activity events',
        },
      }),
    ]);
    invalidateStateCache();
    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/reset error:', err);
    res.status(500).json({ error: 'Failed to reset database' });
  }
});

// Centralized error handler — never leaks stack traces to clients
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err.message === 'CORS_ORIGIN_FORBIDDEN') {
    res.status(403).json({ error: 'Origin not allowed' });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Malformed JSON request body' });
    return;
  }
  console.error('Unhandled API error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

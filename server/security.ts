import crypto from 'node:crypto';

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };
export const SESSION_COOKIE_NAME = 'hunters_sid';

export const ALLOWED_SEVERITIES = new Set(['Critical', 'High', 'Medium', 'Low']);
export const ALLOWED_STATUSES = new Set(['Open', 'In Remediation', 'Patched', 'Verified']);
export const ALLOWED_CATEGORIES = new Set([
  'RCE / Deserialization',
  'SQL Injection',
  'IDOR / BOLA',
  'Auth & JWT Bypass',
  'SSRF',
  'Stored XSS / ATO',
  'Business Logic',
  'Cloud / Misconfig',
]);
export const ALLOWED_ENVS = new Set(['Production', 'Staging', 'Edge / API']);
export const ALLOWED_EXPOSURES = new Set([
  'Public Internet',
  'Partner API',
  'Authenticated Portal',
]);
export const ALLOWED_TIERS = new Set([
  'Tier-0 Core',
  'Tier-1 Revenue',
  'Tier-2 Operational',
]);

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

const DUMMY_PASSWORD_HASH = hashPassword('dummy-constant-time-verification-guard');

export function verifyPassword(plain: string, storedHash: string | null | undefined): boolean {
  const target = storedHash && storedHash.startsWith('scrypt$') ? storedHash : DUMMY_PASSWORD_HASH;
  const parts = target.split('$');
  if (parts.length !== 3) return false;

  const [, salt, expectedHex] = parts;
  const derivedBuf = crypto.scryptSync(plain, salt, 64, SCRYPT_PARAMS);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;

  const matches = crypto.timingSafeEqual(derivedBuf, expectedBuf);
  return Boolean(storedHash) && matches;
}

export function isStrongPassword(plain: string): boolean {
  if (typeof plain !== 'string' || plain.length < 16 || plain.length > 128) {
    return false;
  }
  const hasUpper = /[A-Z]/.test(plain);
  const hasLower = /[a-z]/.test(plain);
  const hasDigit = /[0-9]/.test(plain);
  const hasSymbol = /[^A-Za-z0-9]/.test(plain);
  return hasUpper && hasLower && hasDigit && hasSymbol;
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function buildSessionCookie(
  token: string,
  maxAgeSeconds: number,
  isSecure: boolean
): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
    'SameSite=Strict',
  ];
  if (isSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookie(isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'SameSite=Strict',
  ];
  if (isSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

const DOMAIN_REGEX = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

export function isValidDomain(domain: string): boolean {
  if (domain.length < 3 || domain.length > 180) return false;
  return DOMAIN_REGEX.test(domain);
}

export function clampText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.slice(0, maxLen) || fallback;
}

// In-memory sliding window IP rate limiters
const loginAttemptsByIp = new Map<string, number[]>();
const writeRequestsByIp = new Map<string, number[]>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 12;
const WRITE_MAX_ATTEMPTS = 60;

function checkSlidingWindow(
  store: Map<string, number[]>,
  ip: string,
  limit: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const prev = (store.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= limit) {
    const oldest = prev[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    store.set(ip, prev);
    return { allowed: false, retryAfterSec };
  }
  prev.push(now);
  store.set(ip, prev);
  return { allowed: true, retryAfterSec: 0 };
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  return checkSlidingWindow(loginAttemptsByIp, ip, LOGIN_MAX_ATTEMPTS);
}

export function checkWriteRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  return checkSlidingWindow(writeRequestsByIp, ip, WRITE_MAX_ATTEMPTS);
}

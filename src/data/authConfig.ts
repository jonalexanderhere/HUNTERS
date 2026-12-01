import type { AuthSession, HunterId } from '../types/report';
import { HUNTERS } from './reportData';

export interface OperatorAccount {
  hunter: HunterId;
  positionTier: 'Leader' | 'Management';
  email: string;
  passkey: string;
  accentHex: string;
}

export const OPERATOR_ACCOUNTS: OperatorAccount[] = [
  {
    hunter: 'GHZR',
    positionTier: 'Leader',
    email: 'ghzr@hunters.sec',
    passkey: 'GHZR-2026',
    accentHex: '#E11D48',
  },
  {
    hunter: 'Vroo',
    positionTier: 'Management',
    email: 'vroo@hunters.sec',
    passkey: 'VROO-2026',
    accentHex: '#F59E0B',
  },
  {
    hunter: 'Wony',
    positionTier: 'Management',
    email: 'wony@hunters.sec',
    passkey: 'WONY-2026',
    accentHex: '#38BDF8',
  },
];

export const SESSION_STORAGE_KEY = 'hunters_session_v1';

export function authenticateOperator(
  identifier: string,
  passkey: string
): AuthSession | null {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPass = passkey.trim();
  if (!cleanId || !cleanPass) return null;

  const account = OPERATOR_ACCOUNTS.find(
    (acc) =>
      acc.hunter.toLowerCase() === cleanId || acc.email.toLowerCase() === cleanId
  );
  if (!account || account.passkey !== cleanPass) return null;

  const profile = HUNTERS.find((h) => h.id === account.hunter);

  return {
    hunter: account.hunter,
    positionTier: profile?.positionTier ?? account.positionTier,
    email: account.email,
    role: profile?.role ?? 'Security Researcher',
    loginAt: new Date().toISOString(),
  };
}

export function loadStoredSession(): AuthSession | null {
  try {
    const raw =
      localStorage.getItem(SESSION_STORAGE_KEY) ??
      sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (
      parsed &&
      (parsed.hunter === 'GHZR' ||
        parsed.hunter === 'Vroo' ||
        parsed.hunter === 'Wony')
    ) {
      return {
        ...parsed,
        positionTier:
          parsed.positionTier ??
          (parsed.hunter === 'GHZR' ? 'Leader' : 'Management'),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession, remember: boolean): void {
  try {
    const serialized = JSON.stringify(session);
    if (remember) {
      localStorage.setItem(SESSION_STORAGE_KEY, serialized);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

import type {
  ActivityEvent,
  AuditLogEntry,
  AuthSession,
  FindingStatus,
  ScopeServer,
  Vulnerability,
} from '../types/report';

export interface DbStateResponse {
  scopeServers: ScopeServer[];
  findings: Vulnerability[];
  activityFeed: ActivityEvent[];
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'HUNTERS-Client',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export function apiFetchSession(): Promise<{
  authenticated: boolean;
  operator: AuthSession | null;
}> {
  return requestJson('/api/auth/me');
}

export function apiLogin(
  identifier: string,
  password: string,
  remember: boolean
): Promise<{ operator: AuthSession }> {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password, remember }),
  });
}

export function apiLogout(): Promise<{ ok: boolean }> {
  return requestJson('/api/auth/logout', {
    method: 'POST',
  });
}

export function apiFetchAuditLogs(): Promise<{ logs: AuditLogEntry[] }> {
  return requestJson('/api/audit');
}

export function fetchDbState(): Promise<DbStateResponse> {
  return requestJson<DbStateResponse>('/api/state');
}

export function apiAddScopeServer(
  server: ScopeServer
): Promise<{ server: ScopeServer; activity: ActivityEvent }> {
  return requestJson('/api/scopes', {
    method: 'POST',
    body: JSON.stringify(server),
  });
}

export function apiDetectTechStack(domain: string): Promise<{
  domain: string;
  techStack: string[];
  ipOrNode: string;
  serverHeader: string | null;
  httpStatus: number | null;
}> {
  return requestJson('/api/scopes/detect-tech', {
    method: 'POST',
    body: JSON.stringify({ domain }),
  });
}

export function apiRescanScopeServer(
  domain: string
): Promise<{ server: ScopeServer; activity: ActivityEvent }> {
  return requestJson(`/api/scopes/${encodeURIComponent(domain)}/rescan`, {
    method: 'POST',
  });
}

export function apiRemoveScopeServer(domain: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/scopes/${encodeURIComponent(domain)}`, {
    method: 'DELETE',
  });
}

export function apiAddFinding(
  finding: Vulnerability
): Promise<{ finding: Vulnerability; activity: ActivityEvent }> {
  return requestJson('/api/findings', {
    method: 'POST',
    body: JSON.stringify(finding),
  });
}

export function apiUpdateFindingStatus(
  id: string,
  status: FindingStatus
): Promise<{ finding: Vulnerability; activity: ActivityEvent }> {
  return requestJson(`/api/findings/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function apiClearAllData(): Promise<{ ok: boolean }> {
  return requestJson('/api/reset', {
    method: 'DELETE',
  });
}

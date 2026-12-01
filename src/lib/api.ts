import type {
  ActivityEvent,
  FindingStatus,
  HunterId,
  ScopeServer,
  Severity,
  Vulnerability,
} from '../types/report';

export interface DbStateResponse {
  scopeServers: ScopeServer[];
  findings: Vulnerability[];
  activityFeed: ActivityEvent[];
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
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

export function apiLogActivity(payload: {
  type?: string;
  hunter: HunterId;
  title: string;
  findingId?: string;
  targetDomain?: string;
  severity?: Severity;
  status?: FindingStatus;
}): Promise<{ activity: ActivityEvent }> {
  return requestJson('/api/activity', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiClearAllData(): Promise<{ ok: boolean }> {
  return requestJson('/api/reset', {
    method: 'DELETE',
  });
}

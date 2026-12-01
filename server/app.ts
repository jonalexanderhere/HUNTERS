import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { prisma } from './prisma.js';

export const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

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

app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, database: 'connected' });
  } catch (err) {
    console.error('Healthcheck error:', err);
    res.status(500).json({ ok: false, database: 'error' });
  }
});

app.get('/api/state', async (_req: Request, res: Response) => {
  try {
    const [servers, findings, activities] = await Promise.all([
      prisma.scopeServer.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.vulnerability.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.activityEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    res.json({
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
    });
  } catch (err) {
    console.error('GET /api/state error:', err);
    res.status(500).json({ error: 'Failed to load database state' });
  }
});

app.post('/api/scopes', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      id: string;
      domain: string;
      displayName: string;
      ipOrNode: string;
      environment: string;
      exposure: string;
      criticalityTier: string;
      techStack?: string[];
    };

    const cleanDomain = String(body.domain ?? '').trim().toLowerCase();
    if (!cleanDomain) {
      res.status(400).json({ error: 'Domain is required' });
      return;
    }

    const existing = await prisma.scopeServer.findUnique({
      where: { domain: cleanDomain },
    });
    if (existing) {
      res.status(409).json({ error: `Server ${cleanDomain} already exists in scope` });
      return;
    }

    const [server, activity] = await prisma.$transaction([
      prisma.scopeServer.create({
        data: {
          id: body.id || `SRV-${Date.now()}`,
          domain: cleanDomain,
          displayName: body.displayName || cleanDomain,
          ipOrNode: body.ipOrNode || 'NODE-01',
          environment: body.environment || 'Production',
          exposure: body.exposure || 'Public Internet',
          criticalityTier: body.criticalityTier || 'Tier-0 Core',
          techStack: Array.isArray(body.techStack) ? body.techStack : [],
          addedBy: 'GHZR',
        },
      }),
      prisma.activityEvent.create({
        data: {
          id: `ACT-${Date.now()}`,
          type: 'scope-change',
          hunter: 'GHZR',
          title: `Deployed scope server ${cleanDomain}`,
          targetDomain: cleanDomain,
        },
      }),
    ]);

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

app.delete('/api/scopes/:domain', async (req: Request, res: Response) => {
  try {
    const domain = decodeURIComponent(String(req.params.domain ?? '')).toLowerCase();
    if (!domain) {
      res.status(400).json({ error: 'Domain parameter required' });
      return;
    }

    await prisma.scopeServer.deleteMany({ where: { domain } });
    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/scopes error:', err);
    res.status(500).json({ error: 'Failed to remove scope server' });
  }
});

app.post('/api/findings', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      id: string;
      title: string;
      targetDomain: string;
      endpoint: string;
      severity: string;
      cvssScore: number;
      cvssVector: string;
      cwe: string;
      category: string;
      status?: string;
      hunter: string;
      discoveredAt: string;
      summary: string;
      impact: string;
      pocRequest: string;
      remediation?: string[];
    };

    if (!body.title?.trim() || !body.targetDomain?.trim()) {
      res.status(400).json({ error: 'Title and targetDomain are required' });
      return;
    }

    const findingId = body.id || `HNT-2026-${Date.now()}`;

    const [finding, activity] = await prisma.$transaction([
      prisma.vulnerability.create({
        data: {
          id: findingId,
          title: body.title.trim(),
          targetDomain: body.targetDomain.trim(),
          endpoint: body.endpoint?.trim() || '/',
          severity: body.severity || 'High',
          cvssScore: Number(body.cvssScore) || 7.5,
          cvssVector: body.cvssVector || 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N',
          cwe: body.cwe || 'CWE-200',
          category: body.category || 'IDOR / BOLA',
          status: body.status || 'Open',
          hunter: body.hunter || 'Wony',
          discoveredAt: body.discoveredAt || new Date().toISOString().slice(0, 10),
          summary: body.summary?.trim() || '',
          impact: body.impact?.trim() || '',
          pocRequest: body.pocRequest || '',
          remediation: Array.isArray(body.remediation) ? body.remediation : [],
        },
      }),
      prisma.activityEvent.create({
        data: {
          id: `ACT-${Date.now()}`,
          type: 'new-report',
          hunter: body.hunter || 'Wony',
          findingId,
          title: body.title.trim(),
          targetDomain: body.targetDomain.trim(),
          severity: body.severity || 'High',
          status: body.status || 'Open',
        },
      }),
    ]);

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

app.patch('/api/findings/:id/status', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id ?? '');
    const { status } = req.body as { status: string };
    if (!id || !status) {
      res.status(400).json({ error: 'id and status are required' });
      return;
    }

    const updated = await prisma.vulnerability.update({
      where: { id },
      data: { status },
    });

    const activity = await prisma.activityEvent.create({
      data: {
        id: `ACT-${Date.now()}`,
        type: 'status-change',
        hunter: updated.hunter,
        findingId: updated.id,
        title: `${updated.id} status updated to ${status}`,
        targetDomain: updated.targetDomain,
        severity: updated.severity,
        status,
      },
    });

    res.json({
      finding: updated,
      activity: { ...serializeActivity(activity), isFresh: true },
    });
  } catch (err) {
    console.error('PATCH /api/findings/:id/status error:', err);
    res.status(500).json({ error: 'Failed to update finding status' });
  }
});

app.post('/api/activity', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      type?: string;
      hunter: string;
      title: string;
      findingId?: string;
      targetDomain?: string;
      severity?: string;
      status?: string;
    };

    const activity = await prisma.activityEvent.create({
      data: {
        id: `ACT-${Date.now()}`,
        type: body.type || 'system',
        hunter: body.hunter || 'GHZR',
        title: body.title || 'System event',
        findingId: body.findingId ?? null,
        targetDomain: body.targetDomain ?? null,
        severity: body.severity ?? null,
        status: body.status ?? null,
      },
    });

    res.status(201).json({
      activity: { ...serializeActivity(activity), isFresh: true },
    });
  } catch (err) {
    console.error('POST /api/activity error:', err);
    res.status(500).json({ error: 'Failed to log activity' });
  }
});

app.delete('/api/reset', async (_req: Request, res: Response) => {
  try {
    await prisma.$transaction([
      prisma.activityEvent.deleteMany(),
      prisma.vulnerability.deleteMany(),
      prisma.scopeServer.deleteMany(),
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/reset error:', err);
    res.status(500).json({ error: 'Failed to reset database' });
  }
});

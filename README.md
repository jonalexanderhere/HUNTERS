# HUNTERS

**HUNTERS by PhoenixCysec** — Modern TypeScript Security Assessment & Vulnerability Intelligence Dashboard.

## Team Structure
- **GHZR** — Leader · Full Scope & Server Governance
- **Vroo** — Management · Hunter (Auth Architecture & Business Logic)
- **Wony** — Management · Hunter (Attack Surface, Client & Cloud)

## Key Capabilities
- **GHZR Server Scope Topology**: Deploy and manage authorized target server nodes directly inside Scope.
- **Real-Time Server Attack Visualization**: Live attack beam, packet trajectory, and real-time typewriter report readout on the target server node whenever **Wony** or **Vroo** publishes a report.
- **Full Monitoring & PoC Inspection**: Live Telemetry Bento, Top High-Risk Websites ranking, Vulnerability Register with PoC drawer, and Markdown/PDF export.

## Local Development
```bash
npm install
npm run dev
```

## Vercel Deployment
Set these Environment Variables in your Vercel Project Settings before deploying:
- `DATABASE_URL` (Direct PostgreSQL URL for migrations)
- `DATABASE_URL_POOLED` (Pooled PostgreSQL URL for runtime queries)
- `POSTGRES_URL`
- `PRISMA_DATABASE_URL`


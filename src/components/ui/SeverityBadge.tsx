import type { FindingStatus, HunterId, Severity } from '../../types/report';

const SEVERITY_STYLES: Record<Severity, { pill: string; dot: string }> = {
  Critical: {
    pill: 'bg-rose-500/10 text-rose-300 ring-1 ring-rose-500/25',
    dot: 'bg-rose-500',
  },
  High: {
    pill: 'bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/25',
    dot: 'bg-amber-400',
  },
  Medium: {
    pill: 'bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/25',
    dot: 'bg-sky-400',
  },
  Low: {
    pill: 'bg-zinc-500/12 text-zinc-300 ring-1 ring-zinc-500/25',
    dot: 'bg-zinc-400',
  },
};

const STATUS_STYLES: Record<FindingStatus, { pill: string; dot: string }> = {
  Open: {
    pill: 'bg-rose-500/10 text-rose-200 ring-1 ring-rose-500/20',
    dot: 'bg-rose-400',
  },
  'In Remediation': {
    pill: 'bg-amber-500/10 text-amber-200 ring-1 ring-amber-500/20',
    dot: 'bg-amber-400',
  },
  Patched: {
    pill: 'bg-sky-500/10 text-sky-200 ring-1 ring-sky-500/20',
    dot: 'bg-sky-400',
  },
  Verified: {
    pill: 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/25',
    dot: 'bg-emerald-400',
  },
};

const HUNTER_STYLES: Record<HunterId, string> = {
  GHZR: 'bg-rose-500/10 text-rose-300 ring-1 ring-rose-500/25',
  Vroo: 'bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/25',
  Wony: 'bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/25',
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const s = SEVERITY_STYLES[severity];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide ${s.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: FindingStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide ${s.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

export function HunterBadge({ hunter }: { hunter: HunterId }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono-code text-[11px] font-medium tracking-wider ${HUNTER_STYLES[hunter]}`}
    >
      {hunter}
    </span>
  );
}

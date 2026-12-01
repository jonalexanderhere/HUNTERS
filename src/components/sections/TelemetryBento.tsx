import { useState } from 'react';
import { Bug, CheckCircle, Crosshair, Pulse } from '@phosphor-icons/react';
import type { OverallStats, Severity, TimelinePoint } from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { Reveal } from '../ui/Reveal';

interface TelemetryBentoProps {
  stats: OverallStats;
  timeline: TimelinePoint[];
  pulseKey?: number;
  onFilterBySeverity: (severity: Severity) => void;
}

const SEVERITY_CARDS: Array<{
  severity: Severity;
  label: string;
  barColor: string;
  textColor: string;
  dotColor: string;
  sla: string;
}> = [
  {
    severity: 'Critical',
    label: 'Critical',
    barColor: 'bg-rose-500',
    textColor: 'text-rose-400',
    dotColor: 'bg-rose-500',
    sla: 'SLA <= 24h',
  },
  {
    severity: 'High',
    label: 'High',
    barColor: 'bg-amber-400',
    textColor: 'text-amber-300',
    dotColor: 'bg-amber-400',
    sla: 'SLA <= 72h',
  },
  {
    severity: 'Medium',
    label: 'Medium',
    barColor: 'bg-sky-400',
    textColor: 'text-sky-300',
    dotColor: 'bg-sky-400',
    sla: 'SLA <= 14d',
  },
  {
    severity: 'Low',
    label: 'Low',
    barColor: 'bg-zinc-400',
    textColor: 'text-zinc-300',
    dotColor: 'bg-zinc-400',
    sla: 'SLA <= 30d',
  },
];

export function TelemetryBento({
  stats,
  timeline,
  pulseKey = 0,
  onFilterBySeverity,
}: TelemetryBentoProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const safeTotal = Math.max(stats.total, 1);

  // SVG chart coordinate math
  const chartW = 540;
  const chartH = 180;
  const padX = 28;
  const padY = 22;
  const maxY = Math.max(
    ...timeline.map((t) => Math.max(t.discovered, t.remediated, t.cumulativeOpen)),
    10
  );

  const getX = (idx: number) =>
    padX + (idx / Math.max(timeline.length - 1, 1)) * (chartW - padX * 2);
  const getY = (val: number) =>
    chartH - padY - (val / maxY) * (chartH - padY * 2);

  const discoveredPoints =
    timeline.length > 0
      ? timeline.map((p, i) => `${getX(i)},${getY(p.discovered)}`).join(' ')
      : '';
  const remediatedPoints =
    timeline.length > 0
      ? timeline.map((p, i) => `${getX(i)},${getY(p.remediated)}`).join(' ')
      : '';
  const discoveredArea =
    timeline.length > 0
      ? `${getX(0)},${chartH - padY} ${discoveredPoints} ${getX(
          timeline.length - 1
        )},${chartH - padY}`
      : '';

  const activePoint =
    timeline.length > 0
      ? hoveredIdx !== null
        ? timeline[hoveredIdx]
        : timeline[timeline.length - 1]
      : null;

  return (
    <section id="overview" className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <Eyebrow>02 // VULNERABILITY TELEMETRY</Eyebrow>
              <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-tight mt-4 text-[#F4F4F0]">
                Severity &amp; Exposure Distribution
              </h2>
            </div>
            <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
              Klik kartu keparahan di bawah untuk memfilter langsung daftar temuan pada
              Findings Register. Seluruh metrik dihitung real-time dari register aktif.
            </p>
          </div>
        </Reveal>

        {/* Asymmetrical 12-Col Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Hero Bento: Total Vulnerabilities & Remediation Progress */}
          <Reveal className="lg:col-span-5">
            <BezelCard className="h-full" innerClassName="p-6 sm:p-8 flex flex-col justify-between gap-8">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-zinc-400">
                    Total Verified Findings
                  </span>
                  <span className="w-9 h-9 rounded-full bg-white/[0.05] ring-1 ring-white/[0.08] flex items-center justify-center text-rose-400">
                    <Bug size={18} weight="light" />
                  </span>
                </div>

                <div className="mt-6 flex items-baseline gap-4">
                  <span
                    key={pulseKey}
                    className={`font-display text-6xl sm:text-7xl font-semibold tracking-tight tabular-nums text-white ${
                      pulseKey > 0 ? 'animate-number-pop' : ''
                    }`}
                  >
                    {stats.total}
                  </span>
                  <div className="flex flex-col">
                    <span className="font-mono-code text-xs text-rose-400 tabular-nums">
                      {stats.openCriticalCount} Open Critical
                    </span>
                    <span className="font-mono-code text-xs text-zinc-500 tabular-nums">
                      Mean CVSS v3.1: {stats.avgCvss}
                    </span>
                  </div>
                </div>

                {/* Stacked Severity Ratio Bar */}
                <div className="mt-8">
                  <div className="flex justify-between font-mono-code text-[11px] text-zinc-400 mb-2.5">
                    <span>Severity Composition</span>
                    <span className="tabular-nums">100% Triaged</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-white/[0.05] overflow-hidden flex gap-0.5 p-0.5">
                    {SEVERITY_CARDS.map((item) => {
                      const pct = (stats.counts[item.severity] / safeTotal) * 100;
                      if (pct === 0) return null;
                      return (
                        <div
                          key={item.severity}
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full ${item.barColor} transition-[width] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]`}
                          title={`${item.label}: ${stats.counts[item.severity]}`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-white/[0.06] flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                    Remediation Progress
                  </span>
                  <span className="font-display text-2xl font-medium text-emerald-400 tabular-nums mt-1 block">
                    {stats.remediationRate}% Resolved
                  </span>
                </div>
                <div className="text-right font-mono-code text-xs text-zinc-400 tabular-nums">
                  <div>
                    {stats.statusCounts.Patched + stats.statusCounts.Verified} Patched / Verified
                  </div>
                  <div className="text-zinc-500">
                    {stats.statusCounts.Open + stats.statusCounts['In Remediation']} Active Queue
                  </div>
                </div>
              </div>
            </BezelCard>
          </Reveal>

          {/* Right Bento: 4 Severity Clickable Cards + Discovery vs Remediation SVG Chart */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {SEVERITY_CARDS.map((card, i) => (
                <Reveal key={card.severity} delayMs={i * 50}>
                  <BezelCard
                    interactive
                    onClick={() => onFilterBySeverity(card.severity)}
                    innerClassName="p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                        {card.label}
                      </span>
                      <span className={`w-2 h-2 rounded-full ${card.dotColor}`} />
                    </div>
                    <div>
                      <span
                        className={`font-display text-3xl sm:text-4xl font-semibold tabular-nums ${card.textColor}`}
                      >
                        {stats.counts[card.severity]}
                      </span>
                      <div className="mt-1 font-mono-code text-[10px] text-zinc-500 tabular-nums">
                        {card.sla}
                      </div>
                    </div>
                  </BezelCard>
                </Reveal>
              ))}
            </div>

            <Reveal delayMs={120}>
              <BezelCard innerClassName="p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <div className="flex items-center gap-2.5">
                    <Pulse size={18} weight="light" className="text-zinc-300" />
                    <div>
                      <h3 className="text-sm font-medium text-zinc-100">
                        Discovery vs Remediation Velocity
                      </h3>
                      <p className="font-mono-code text-[11px] text-zinc-500">
                        {activePoint ? (
                          <>
                            {activePoint.week} ({activePoint.dateRange}) — Found{' '}
                            <span className="text-rose-300">{activePoint.discovered}</span> · Fixed{' '}
                            <span className="text-emerald-300">{activePoint.remediated}</span> · Open Backlog{' '}
                            <span className="text-zinc-200">{activePoint.cumulativeOpen}</span>
                          </>
                        ) : (
                          'Awaiting live reports from Wony / Vroo'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 font-mono-code text-[11px] text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500" /> Discovered
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" /> Remediated
                    </span>
                  </div>
                </div>

                <div className="w-full overflow-hidden">
                  <svg
                    viewBox={`0 0 ${chartW} ${chartH}`}
                    className="w-full h-44 overflow-visible"
                    role="img"
                    aria-label="Discovery vs Remediation Telemetry Chart"
                  >
                    <defs>
                      <linearGradient id="hntDiscGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#E11D48" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#E11D48" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {[0.25, 0.5, 0.75, 1].map((ratio) => {
                      const y = chartH - padY - ratio * (chartH - padY * 2);
                      return (
                        <line
                          key={ratio}
                          x1={padX}
                          y1={y}
                          x2={chartW - padX}
                          y2={y}
                          stroke="rgba(255,255,255,0.06)"
                          strokeDasharray="3 4"
                        />
                      );
                    })}

                    {timeline.length === 0 ? (
                      <text
                        x={chartW / 2}
                        y={chartH / 2}
                        textAnchor="middle"
                        fill="#71717A"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        STANDBY // AWAITING LIVE REPORTS
                      </text>
                    ) : (
                      <>
                        <polygon points={discoveredArea} fill="url(#hntDiscGrad)" />

                        <polyline
                          fill="none"
                          stroke="#E11D48"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={discoveredPoints}
                        />
                        <polyline
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={remediatedPoints}
                        />
                      </>
                    )}

                    {timeline.map((pt, idx) => {
                      const cx = getX(idx);
                      const cyDisc = getY(pt.discovered);
                      const cyRem = getY(pt.remediated);
                      const isActive = hoveredIdx === idx;
                      return (
                        <g
                          key={pt.week}
                          onMouseEnter={() => setHoveredIdx(idx)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          className="cursor-pointer"
                        >
                          {isActive && (
                            <line
                              x1={cx}
                              y1={padY}
                              x2={cx}
                              y2={chartH - padY}
                              stroke="rgba(255,255,255,0.18)"
                              strokeWidth="1"
                            />
                          )}
                          <circle
                            cx={cx}
                            cy={cyDisc}
                            r={isActive ? 5 : 3.5}
                            fill="#050505"
                            stroke="#E11D48"
                            strokeWidth="2"
                          />
                          <circle
                            cx={cx}
                            cy={cyRem}
                            r={isActive ? 5 : 3.5}
                            fill="#050505"
                            stroke="#10B981"
                            strokeWidth="2"
                          />
                          <text
                            x={cx}
                            y={chartH - 4}
                            textAnchor="middle"
                            fill={isActive ? '#F4F4F0' : '#71717A'}
                            fontSize="10"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {pt.week}
                          </text>
                          <rect
                            x={cx - 28}
                            y={0}
                            width={56}
                            height={chartH}
                            fill="transparent"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </BezelCard>
            </Reveal>
          </div>

          {/* Bottom Left: OWASP / Category Breakdown */}
          <Reveal delayMs={100} className="lg:col-span-6">
            <BezelCard className="h-full" innerClassName="p-6 sm:p-7">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5">
                  <Crosshair size={18} weight="light" className="text-zinc-300" />
                  <h3 className="text-sm font-medium text-zinc-100">
                    Vulnerability Vector Breakdown
                  </h3>
                </div>
                <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                  OWASP Mapping
                </span>
              </div>

              <div className="space-y-4">
                {stats.categoryBreakdown.length === 0 ? (
                  <p className="py-8 text-center font-mono-code text-xs text-zinc-500">
                    Belum ada kategori temuan tercatat.
                  </p>
                ) : (
                  stats.categoryBreakdown.map((item) => (
                    <div key={item.category}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-zinc-200 font-medium">{item.category}</span>
                        <span className="font-mono-code text-zinc-400 tabular-nums">
                          {item.count} ({item.pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.05] overflow-hidden">
                        <div
                          style={{ width: `${Math.max(item.pct, 6)}%` }}
                          className="h-full rounded-full bg-zinc-200/80 transition-[width] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </BezelCard>
          </Reveal>

          {/* Bottom Right: Remediation Lifecycle Pipeline */}
          <Reveal delayMs={160} className="lg:col-span-6">
            <BezelCard className="h-full" innerClassName="p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle size={18} weight="light" className="text-emerald-400" />
                    <h3 className="text-sm font-medium text-zinc-100">
                      Remediation Pipeline &amp; SLA Posture
                    </h3>
                  </div>
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                    Live Triage
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(
                    [
                      { key: 'Open', accent: 'text-rose-300', bar: 'bg-rose-500' },
                      { key: 'In Remediation', accent: 'text-amber-300', bar: 'bg-amber-400' },
                      { key: 'Patched', accent: 'text-sky-300', bar: 'bg-sky-400' },
                      { key: 'Verified', accent: 'text-emerald-300', bar: 'bg-emerald-400' },
                    ] as const
                  ).map((st) => {
                    const count = stats.statusCounts[st.key];
                    const pct = Math.round((count / safeTotal) * 100);
                    return (
                      <div
                        key={st.key}
                        className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-4 flex flex-col justify-between gap-3"
                      >
                        <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-400">
                          {st.key}
                        </span>
                        <div>
                          <span className={`font-display text-3xl font-semibold tabular-nums ${st.accent}`}>
                            {count}
                          </span>
                          <span className="ml-1.5 font-mono-code text-[11px] text-zinc-500 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                          <div style={{ width: `${pct}%` }} className={`h-full ${st.bar}`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-zinc-400">
                  Prioritas eskalasi tim berfokus pada{' '}
                  <span className="text-zinc-200 font-medium">
                    {stats.openCriticalCount} temuan Critical aktif
                  </span>{' '}
                  yang berdampak langsung ke sistem pembayaran dan identitas SSO.
                </span>
                <span className="font-mono-code text-[11px] text-rose-400 uppercase tracking-wider">
                  24h Watch
                </span>
              </div>
            </BezelCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  CaretDown,
  CaretUp,
  Crown,
  HardDrives,
  PaperPlaneTilt,
  Plus,
  Pulse,
  Terminal,
} from '@phosphor-icons/react';
import type {
  ActiveServerAttack,
  ActivityEvent,
  ComputedHunterStats,
  ComputedTargetRisk,
  HunterId,
  Severity,
  Vulnerability,
  VulnerabilityCategory,
} from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';
import { ServerRackNode } from '../ui/ServerRackNode';
import { HunterBadge, SeverityBadge } from '../ui/SeverityBadge';

interface HunterDashboardSectionProps {
  hunterStats: ComputedHunterStats[];
  targetRisks: ComputedTargetRisk[];
  findings: Vulnerability[];
  activityFeed: ActivityEvent[];
  activeHunterPulse: HunterId | null;
  activeAttack: ActiveServerAttack | null;
  nextFindingId: string;
  defaultHunter: HunterId;
  onSubmitReport: (finding: Vulnerability) => void;
  onInspectFinding: (id: string) => void;
  onFilterByHunter: (hunter: HunterId) => void;
  onSelectTarget: (domain: string) => void;
  onGoToScope: () => void;
}

const CATEGORIES: VulnerabilityCategory[] = [
  'RCE / Deserialization',
  'SQL Injection',
  'IDOR / BOLA',
  'Auth & JWT Bypass',
  'SSRF',
  'Stored XSS / ATO',
  'Business Logic',
  'Cloud / Misconfig',
];

export function HunterDashboardSection({
  hunterStats,
  targetRisks,
  findings,
  activityFeed,
  activeHunterPulse,
  activeAttack,
  nextFindingId,
  defaultHunter,
  onSubmitReport,
  onInspectFinding,
  onFilterByHunter,
  onSelectTarget,
  onGoToScope,
}: HunterDashboardSectionProps) {
  const formSectionRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [isComposerOpen, setIsComposerOpen] = useState(true);
  const [selectedReporter, setSelectedReporter] = useState<HunterId>(
    defaultHunter === 'GHZR' ? 'Wony' : defaultHunter
  );
  const [title, setTitle] = useState('');
  const [targetDomain, setTargetDomain] = useState(targetRisks[0]?.server.domain ?? '');
  const [endpoint, setEndpoint] = useState('POST /api/v1/resource');
  const [severity, setSeverity] = useState<Severity>('Critical');
  const [cvssScore, setCvssScore] = useState('9.1');
  const [cwe, setCwe] = useState('CWE-284');
  const [category, setCategory] = useState<VulnerabilityCategory>('IDOR / BOLA');
  const [summary, setSummary] = useState('');
  const [impact, setImpact] = useState('');
  const [pocRequest, setPocRequest] = useState(
    'GET /api/v1/resource HTTP/2\nHost: target.domain\nX-HNT-Probe: verified-poc'
  );
  const [remediationText, setRemediationText] = useState(
    'Terapkan validasi otorisasi ketat pada endpoint server.'
  );

  useEffect(() => {
    setSelectedReporter(defaultHunter === 'GHZR' ? 'Wony' : defaultHunter);
  }, [defaultHunter]);

  useEffect(() => {
    if (
      targetRisks.length > 0 &&
      !targetRisks.some((t) => t.server.domain === targetDomain)
    ) {
      setTargetDomain(targetRisks[0].server.domain);
    } else if (targetRisks.length === 0) {
      setTargetDomain('');
    }
  }, [targetRisks, targetDomain]);

  const focusComposerForHunter = (hunter: HunterId) => {
    setSelectedReporter(hunter);
    setIsComposerOpen(true);
    window.setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => {
        titleInputRef.current?.focus();
      }, 280);
    }, 40);
  };

  const handleClearDraft = () => {
    setTitle('');
    setSummary('');
    setImpact('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!targetDomain || !title.trim() || !summary.trim()) return;

    const parsedCvss = Math.min(10, Math.max(0.1, Number(cvssScore) || 8.0));
    const newFinding: Vulnerability = {
      id: nextFindingId,
      title: title.trim(),
      targetDomain,
      endpoint: endpoint.trim() || '/',
      severity,
      cvssScore: Number(parsedCvss.toFixed(1)),
      cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N',
      cwe: cwe.trim() || 'CWE-200',
      category,
      status: 'Open',
      hunter: selectedReporter,
      discoveredAt: new Date().toISOString().slice(0, 10),
      summary: summary.trim(),
      impact:
        impact.trim() ||
        'Berpotensi mengekspos data sensitif atau modifikasi state server tanpa otorisasi.',
      pocRequest: pocRequest.trim() || `GET ${endpoint.trim() || '/'} HTTP/2\nHost: ${targetDomain}`,
      remediation: remediationText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };

    onSubmitReport(newFinding);
    handleClearDraft();
  };

  return (
    <section id="dashboard" className="py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <Eyebrow tone="emerald">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-radar-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  01 // 3-HUNTER LIVE COMMAND DECK
                </Eyebrow>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] px-3 py-1 font-mono-code text-[10px] tracking-[0.18em] text-zinc-300">
                  <img
                    src="/logo-h-monogram.png"
                    alt="H Monogram"
                    className="h-3.5 w-3.5 object-contain brightness-125"
                  />
                  GHZR SCOPE · WONY &amp; VROO HUNTERS
                </span>
              </div>

              <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-tight mt-4 text-[#F4F4F0]">
                GHZR · Vroo · Wony Live Workspace
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <IslandButton
                variant="secondary"
                size="sm"
                onClick={onGoToScope}
                icon={<HardDrives size={14} weight="light" />}
              >
                Manage Scope ({targetRisks.length})
              </IslandButton>
              <IslandButton
                variant="primary"
                size="sm"
                onClick={() => focusComposerForHunter(selectedReporter)}
                icon={<Plus size={14} weight="light" />}
              >
                Submit Report
              </IslandButton>
            </div>
          </div>
        </Reveal>

        {/* Top Row: 3 Operator Cards + Live Report Stream */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {hunterStats.map((item, idx) => {
              const isPulsing = activeHunterPulse === item.profile.id;
              const latestMine = findings.find((f) => f.hunter === item.profile.id) ?? null;

              return (
                <Reveal key={item.profile.id} delayMs={idx * 70}>
                  <BezelCard
                    className={
                      isPulsing ? 'ring-rose-500/50 bg-rose-500/[0.07]' : ''
                    }
                    innerClassName="p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-5"
                  >
                    {isPulsing && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-rose-500/20 via-transparent to-sky-500/10 animate-highlight-sweep"
                      />
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="relative flex h-2.5 w-2.5">
                            {isPulsing && (
                              <span
                                style={{ backgroundColor: item.profile.accentHex }}
                                className="animate-radar-pulse absolute inline-flex h-full w-full rounded-full"
                              />
                            )}
                            <span
                              style={{ backgroundColor: item.profile.accentHex }}
                              className="relative inline-flex rounded-full h-2.5 w-2.5"
                            />
                          </span>
                          <h3 className="font-display text-2xl font-semibold tracking-tight text-white">
                            {item.profile.callsign}
                          </h3>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-code text-[10px] uppercase tracking-wider ${
                            item.profile.positionTier === 'Leader'
                              ? 'bg-rose-500/15 ring-1 ring-rose-500/35 text-rose-300'
                              : 'bg-white/[0.05] ring-1 ring-white/[0.1] text-zinc-300'
                          }`}
                        >
                          {item.profile.positionTier === 'Leader' && (
                            <Crown size={11} weight="light" />
                          )}
                          {item.profile.positionTier}
                        </span>
                      </div>

                      <p className={`text-xs font-medium mt-1 ${item.profile.accentClass}`}>
                        {item.profile.focusTitle}
                      </p>

                      <div className="mt-5 flex items-baseline justify-between">
                        <div>
                          <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block">
                            Reports Logged
                          </span>
                          <span
                            key={`${item.profile.id}-${item.totalFindings}`}
                            className={`font-display text-4xl font-semibold tabular-nums text-white mt-0.5 ${
                              isPulsing ? 'animate-number-pop' : ''
                            }`}
                          >
                            {item.totalFindings}
                          </span>
                        </div>
                        <div className="text-right font-mono-code text-[11px] tabular-nums">
                          <div className="text-rose-300">C:{item.counts.Critical}</div>
                          <div className="text-amber-300">H:{item.counts.High}</div>
                        </div>
                      </div>

                      <div className="mt-4 h-1.5 w-full rounded-full bg-white/[0.05] overflow-hidden">
                        <div
                          style={{
                            width: `${item.totalFindings > 0 ? Math.max(item.sharePct, 10) : 0}%`,
                            backgroundColor: item.profile.accentHex,
                          }}
                          className="h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
                        />
                      </div>
                    </div>

                    {latestMine ? (
                      <button
                        type="button"
                        onClick={() => onInspectFinding(latestMine.id)}
                        className="group/poc w-full text-left rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] ring-1 ring-white/[0.07] p-3.5 transition-colors duration-300 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono-code text-[10px] text-zinc-400">
                            Latest · {latestMine.id}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono-code text-[10px] text-rose-300 tabular-nums">
                            <Terminal size={11} weight="light" />
                            <span>PoC · {latestMine.cvssScore.toFixed(1)}</span>
                          </span>
                        </div>
                        <p className="text-xs font-medium text-zinc-200 group-hover/poc:text-white line-clamp-2 leading-snug">
                          {latestMine.title}
                        </p>
                      </button>
                    ) : (
                      <div className="rounded-2xl bg-white/[0.02] ring-1 ring-white/[0.05] p-3.5">
                        <span className="font-mono-code text-[10px] text-zinc-500 block">
                          {item.profile.positionTier === 'Leader'
                            ? 'Scope Governance Ready'
                            : 'Standby for Target Report'}
                        </span>
                        <p className="text-xs text-zinc-400 mt-1">
                          {item.profile.positionTier === 'Leader'
                            ? 'Atur server target pada Scope Topology.'
                            : 'Belum ada laporan yang dikirim.'}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => focusComposerForHunter(item.profile.id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.09] px-3 py-1.5 text-[11px] font-medium text-zinc-100 transition-colors duration-300 cursor-pointer"
                      >
                        <Plus size={12} weight="light" />
                        <span>Report</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onFilterByHunter(item.profile.id)}
                        className="inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-400 hover:text-white transition-colors duration-300 cursor-pointer"
                      >
                        <span>Filter</span>
                        <ArrowUpRight size={12} weight="light" />
                      </button>
                    </div>
                  </BezelCard>
                </Reveal>
              );
            })}
          </div>

          <Reveal delayMs={140} className="lg:col-span-4">
            <BezelCard innerClassName="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <Pulse size={16} weight="light" className="text-emerald-400" />
                  <h3 className="text-sm font-medium text-zinc-100">
                    Live Report Stream
                  </h3>
                </div>
                <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                  Real-Time
                </span>
              </div>

              <div className="mt-4 space-y-3 max-h-[370px] overflow-y-auto pr-1">
                {activityFeed.length === 0 ? (
                  <div className="py-14 text-center">
                    <p className="font-mono-code text-xs text-zinc-500">
                      STANDBY // NO LIVE EVENTS
                    </p>
                    <p className="text-xs text-zinc-400 mt-1.5">
                      Log akan muncul real-time saat GHZR menambah server atau Wony/Vroo
                      mengirim laporan.
                    </p>
                  </div>
                ) : (
                  activityFeed.map((ev) => {
                    const canInspect = Boolean(ev.findingId);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        disabled={!canInspect}
                        onClick={() => ev.findingId && onInspectFinding(ev.findingId)}
                        className={`w-full text-left rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-3.5 transition-colors duration-300 ${
                          canInspect ? 'hover:bg-white/[0.055] cursor-pointer' : 'cursor-default'
                        } ${ev.isFresh ? 'animate-report-enter ring-rose-500/35 bg-rose-500/[0.06]' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <HunterBadge hunter={ev.hunter} />
                            {ev.severity && <SeverityBadge severity={ev.severity} />}
                          </div>
                          <span className="font-mono-code text-[10px] text-zinc-500">
                            {ev.timestamp}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-zinc-100 line-clamp-2 leading-snug">
                          {ev.title}
                        </p>

                        {ev.targetDomain && (
                          <p className="font-mono-code text-[10px] text-zinc-500 mt-1 truncate">
                            {ev.findingId ? `${ev.findingId} · ` : ''}
                            {ev.targetDomain}
                          </p>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </BezelCard>
          </Reveal>
        </div>

        {/* Live Target Server Attack Monitor Strip */}
        <div className="mt-6">
          <Reveal delayMs={150}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <HardDrives size={16} weight="light" className="text-zinc-300" />
                <span className="font-mono-code text-xs uppercase tracking-[0.18em] text-zinc-300">
                  Live Scope Server Attack Monitor
                </span>
              </div>
              <span className="font-mono-code text-[11px] text-zinc-500">
                Saat Wony / Vroo mengirim report, server target menampilkan animasi serangan &amp; teks live
              </span>
            </div>

            {targetRisks.length === 0 ? (
              <BezelCard innerClassName="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-rose-300 block">
                    GHZR SCOPE REQUIRED
                  </span>
                  <p className="text-sm font-medium text-white mt-1">
                    Belum ada server scope yang aktif untuk dipantau.
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Tambahkan target server pertama melalui panel Scope milik GHZR agar Wony &amp; Vroo
                    dapat mulai mengirim laporan.
                  </p>
                </div>
                <IslandButton variant="secondary" size="sm" onClick={onGoToScope}>
                  Setup Server in GHZR Scope
                </IslandButton>
              </BezelCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {targetRisks.map((tr) => (
                  <ServerRackNode
                    key={tr.server.domain}
                    targetRisk={tr}
                    activeAttack={activeAttack}
                    onInspectFinding={onInspectFinding}
                    onSelectServer={onSelectTarget}
                  />
                ))}
              </div>
            )}
          </Reveal>
        </div>

        {/* Embedded Hunters Submit Report Console */}
        <div id="hunters-submit" ref={formSectionRef} className="mt-6">
          <Reveal delayMs={180}>
            <BezelCard innerClassName="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-emerald-300 block">
                    SUBMIT REPORT · {nextFindingId}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-medium text-white mt-1">
                    Hunters Report Submission Console
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setIsComposerOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 font-mono-code text-xs text-zinc-200 transition-colors duration-300 cursor-pointer"
                >
                  <span>{isComposerOpen ? 'Collapse Form' : 'Open Submit Form'}</span>
                  {isComposerOpen ? (
                    <CaretUp size={14} weight="light" />
                  ) : (
                    <CaretDown size={14} weight="light" />
                  )}
                </button>
              </div>

              {isComposerOpen && (
                <form
                  onSubmit={handleSubmit}
                  className="mt-6 pt-6 border-t border-white/[0.07] space-y-6 animate-report-enter"
                >
                  <div>
                    <span className="block font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-400 mb-2.5">
                      Reporting Hunter (Wony &amp; Vroo · or Leader GHZR)
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {hunterStats.map((h) => {
                        const active = selectedReporter === h.profile.id;
                        return (
                          <button
                            key={h.profile.id}
                            type="button"
                            onClick={() => setSelectedReporter(h.profile.id)}
                            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono-code text-xs transition-[background-color,box-shadow,color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                              active
                                ? 'bg-white/[0.12] ring-1 ring-white/[0.3] text-white'
                                : 'bg-white/[0.03] ring-1 ring-white/[0.07] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                            }`}
                          >
                            <span
                              style={{ backgroundColor: h.profile.accentHex }}
                              className="w-2 h-2 rounded-full"
                            />
                            <span className="font-semibold">{h.profile.callsign}</span>
                            <span className="text-[10px] text-zinc-400 inline-flex items-center gap-1">
                              {h.profile.positionTier === 'Leader' && (
                                <Crown size={11} weight="light" className="text-rose-300" />
                              )}
                              {h.profile.positionTier === 'Leader' ? 'Leader' : 'Hunter'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {targetRisks.length === 0 ? (
                    <div className="rounded-2xl bg-amber-500/10 ring-1 ring-amber-500/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-amber-200">
                        Belum ada server target dalam scope. Minta <strong>GHZR</strong> menambah
                        server terlebih dahulu di bagian Scope.
                      </p>
                      <button
                        type="button"
                        onClick={onGoToScope}
                        className="rounded-full bg-white text-[#050505] px-4 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Go to GHZR Scope
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        <div className="lg:col-span-6 space-y-4">
                          <div>
                            <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                              Vulnerability Title *
                            </label>
                            <input
                              ref={titleInputRef}
                              required
                              type="text"
                              value={title}
                              onChange={(e) => setTitle(e.target.value)}
                              placeholder="Contoh: Unauthenticated SQL Injection on Login API"
                              className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-white/[0.25]"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                              <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                                Target Scope Server
                              </label>
                              <select
                                value={targetDomain}
                                onChange={(e) => setTargetDomain(e.target.value)}
                                className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-3.5 py-2.5 text-xs font-mono-code text-white focus:outline-none"
                              >
                                {targetRisks.map((t) => (
                                  <option key={t.server.domain} value={t.server.domain}>
                                    {t.server.domain}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                                Affected Endpoint
                              </label>
                              <input
                                type="text"
                                value={endpoint}
                                onChange={(e) => setEndpoint(e.target.value)}
                                className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 font-mono-code text-xs text-white focus:outline-none focus:ring-white/[0.25]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                                Severity
                              </label>
                              <select
                                value={severity}
                                onChange={(e) => setSeverity(e.target.value as Severity)}
                                className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-3 py-2.5 text-xs text-white focus:outline-none"
                              >
                                {(['Critical', 'High', 'Medium', 'Low'] as Severity[]).map(
                                  (s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  )
                                )}
                              </select>
                            </div>

                            <div>
                              <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                                CVSS
                              </label>
                              <input
                                type="number"
                                step="0.1"
                                min="0.1"
                                max="10"
                                value={cvssScore}
                                onChange={(e) => setCvssScore(e.target.value)}
                                className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-3 py-2.5 font-mono-code text-xs text-white focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                                CWE
                              </label>
                              <input
                                type="text"
                                value={cwe}
                                onChange={(e) => setCwe(e.target.value)}
                                className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-3 py-2.5 font-mono-code text-xs text-white focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                                Category
                              </label>
                              <select
                                value={category}
                                onChange={(e) =>
                                  setCategory(e.target.value as VulnerabilityCategory)
                                }
                                className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-3 py-2.5 text-xs text-white focus:outline-none"
                              >
                                {CATEGORIES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-6 space-y-4">
                          <div>
                            <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                              Technical Summary *
                            </label>
                            <textarea
                              required
                              rows={2}
                              value={summary}
                              onChange={(e) => setSummary(e.target.value)}
                              placeholder="Jelaskan mekanisme kerentanan secara teknis dan ringkas..."
                              className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-white/[0.25]"
                            />
                          </div>

                          <div>
                            <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                              Security Impact
                            </label>
                            <input
                              type="text"
                              value={impact}
                              onChange={(e) => setImpact(e.target.value)}
                              placeholder="Dampak bisnis / kebocoran data / eskalasi hak akses"
                              className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                              Sanitized PoC Request
                            </label>
                            <textarea
                              rows={3}
                              value={pocRequest}
                              onChange={(e) => setPocRequest(e.target.value)}
                              className="w-full rounded-2xl bg-[#050505] ring-1 ring-white/[0.09] px-4 py-2.5 font-mono-code text-xs text-zinc-300 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                              Remediation Steps (1 step per line)
                            </label>
                            <textarea
                              rows={2}
                              value={remediationText}
                              onChange={(e) => setRemediationText(e.target.value)}
                              className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 text-xs text-zinc-200 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/[0.06]">
                        <span className="font-mono-code text-[11px] text-zinc-500">
                          Report dari <strong className="text-zinc-200">{selectedReporter}</strong>{' '}
                          akan langsung memicu animasi serangan &amp; teks real-time pada server{' '}
                          <strong className="text-zinc-200">{targetDomain}</strong>
                        </span>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={handleClearDraft}
                            className="rounded-full px-4 py-2 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
                          >
                            Clear Draft
                          </button>
                          <IslandButton
                            type="submit"
                            variant="primary"
                            size="sm"
                            icon={<PaperPlaneTilt size={14} weight="light" />}
                          >
                            Launch Report
                          </IslandButton>
                        </div>
                      </div>
                    </>
                  )}
                </form>
              )}
            </BezelCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

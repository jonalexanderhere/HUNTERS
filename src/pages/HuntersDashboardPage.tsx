import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowsClockwise,
  Cpu,
  Crown,
  Export,
  HardDrives,
  LockKey,
  MagnifyingGlass,
  PaperPlaneTilt,
  Plus,
  Pulse,
  ShieldCheck,
  SignOut,
  Terminal,
} from '@phosphor-icons/react';
import { apiDetectTechStack } from '../lib/api';
import { BezelCard } from '../components/ui/BezelCard';
import { Eyebrow } from '../components/ui/Eyebrow';
import { IslandButton } from '../components/ui/IslandButton';
import { Reveal } from '../components/ui/Reveal';
import { ServerRackNode } from '../components/ui/ServerRackNode';
import { HunterBadge, SeverityBadge, StatusBadge } from '../components/ui/SeverityBadge';
import type {
  ActiveServerAttack,
  ActivityEvent,
  AuditLogEntry,
  AuthSession,
  ComputedHunterStats,
  ComputedTargetRisk,
  FindingStatus,
  OverallStats,
  ScopeServer,
  Severity,
  Vulnerability,
  VulnerabilityCategory,
} from '../types/report';

type ConsoleTab = 'submit' | 'scope' | 'triage' | 'audit';

interface HuntersDashboardPageProps {
  currentUser: AuthSession | null;
  dbStatus: 'connecting' | 'connected' | 'offline';
  stats: OverallStats;
  hunterStats: ComputedHunterStats[];
  targetRisks: ComputedTargetRisk[];
  findings: Vulnerability[];
  activityFeed: ActivityEvent[];
  auditLogs: AuditLogEntry[];
  activeHunterPulse: 'GHZR' | 'Vroo' | 'Wony' | null;
  activeAttack: ActiveServerAttack | null;
  nextFindingId: string;
  nextServerId: string;
  onGoHome: () => void;
  onLogout: () => void;
  onExportMarkdown: () => void;
  onSubmitReport: (finding: Vulnerability) => void;
  onAddScopeServer: (server: ScopeServer) => Promise<boolean> | void;
  onRescanScopeServer: (domain: string) => Promise<void>;
  onRemoveScopeServer: (domain: string) => void;
  onUpdateStatus: (id: string, status: FindingStatus) => void;
  onInspectFinding: (id: string) => void;
  onRefreshAuditLogs: () => void;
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

const STATUSES: FindingStatus[] = ['Open', 'In Remediation', 'Patched', 'Verified'];

export function HuntersDashboardPage({
  currentUser,
  dbStatus,
  stats,
  hunterStats,
  targetRisks,
  findings,
  activityFeed,
  auditLogs,
  activeHunterPulse,
  activeAttack,
  nextFindingId,
  nextServerId,
  onGoHome,
  onLogout,
  onExportMarkdown,
  onSubmitReport,
  onAddScopeServer,
  onRescanScopeServer,
  onRemoveScopeServer,
  onUpdateStatus,
  onInspectFinding,
  onRefreshAuditLogs,
}: HuntersDashboardPageProps) {
  const consoleRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('submit');

  // Submit Report form state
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

  // GHZR Scope form state (Tech Stack & IP auto-detected)
  const [srvDomain, setSrvDomain] = useState('');
  const [srvDisplayName, setSrvDisplayName] = useState('');
  const [srvIpOrNode, setSrvIpOrNode] = useState('AUTO-DETECT');
  const [srvEnvironment, setSrvEnvironment] =
    useState<ScopeServer['environment']>('Production');
  const [srvExposure, setSrvExposure] =
    useState<ScopeServer['exposure']>('Public Internet');
  const [srvCriticality, setSrvCriticality] =
    useState<ScopeServer['criticalityTier']>('Tier-0 Core');
  const [detectedTechStack, setDetectedTechStack] = useState<string[]>([]);
  const [detectedHttpStatus, setDetectedHttpStatus] = useState<number | null>(null);
  const [isDetectingTech, setIsDetectingTech] = useState(false);
  const [isDeployingScope, setIsDeployingScope] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const detectSeqRef = useRef(0);

  // Triage search state
  const [triageSearch, setTriageSearch] = useState('');

  const isAuthenticated = Boolean(currentUser);
  const isLeader = currentUser?.positionTier === 'Leader' && currentUser?.hunter === 'GHZR';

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

  useEffect(() => {
    if (consoleTab === 'audit' && isLeader) {
      onRefreshAuditLogs();
    }
  }, [consoleTab, isLeader, onRefreshAuditLogs]);

  useEffect(() => {
    if (consoleTab !== 'scope' || !isLeader) return;

    const cleanDomain = srvDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    const isLikelyDomain =
      /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(
        cleanDomain
      );

    if (!isLikelyDomain) {
      setDetectedTechStack([]);
      setDetectedHttpStatus(null);
      setDetectError(null);
      return;
    }

    const seq = ++detectSeqRef.current;
    const timer = window.setTimeout(async () => {
      setDetectError(null);
      setIsDetectingTech(true);
      try {
        const res = await apiDetectTechStack(cleanDomain);
        if (detectSeqRef.current !== seq) return;
        setDetectedTechStack(res.techStack);
        setSrvIpOrNode(res.ipOrNode);
        setDetectedHttpStatus(res.httpStatus);
      } catch (err) {
        if (detectSeqRef.current !== seq) return;
        setDetectedTechStack([]);
        setDetectedHttpStatus(null);
        setDetectError(err instanceof Error ? err.message : 'Gagal auto-detect tech stack');
      } finally {
        if (detectSeqRef.current === seq) {
          setIsDetectingTech(false);
        }
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [srvDomain, consoleTab, isLeader]);

  const triageList = useMemo(() => {
    const q = triageSearch.trim().toLowerCase();
    if (!q) return findings;
    return findings.filter((f) =>
      `${f.id} ${f.title} ${f.targetDomain} ${f.hunter} ${f.severity} ${f.cwe}`
        .toLowerCase()
        .includes(q)
    );
  }, [findings, triageSearch]);

  const focusTabAndScroll = (tab: ConsoleTab) => {
    setConsoleTab(tab);
    window.setTimeout(() => {
      consoleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (tab === 'submit') {
        window.setTimeout(() => titleInputRef.current?.focus(), 260);
      }
    }, 40);
  };

  const handleReportSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser || !targetDomain || !title.trim() || !summary.trim()) return;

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
      hunter: currentUser.hunter,
      discoveredAt: new Date().toISOString().slice(0, 10),
      summary: summary.trim(),
      impact:
        impact.trim() ||
        'Berpotensi mengekspos data sensitif atau modifikasi state server tanpa otorisasi.',
      pocRequest:
        pocRequest.trim() ||
        `GET ${endpoint.trim() || '/'} HTTP/2\nHost: ${targetDomain}`,
      remediation: remediationText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };

    onSubmitReport(newFinding);
    setTitle('');
    setSummary('');
    setImpact('');
  };

  const handleAutoDetectTech = async () => {
    const cleanDomain = srvDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (!cleanDomain || isDetectingTech) return;

    const seq = ++detectSeqRef.current;
    setDetectError(null);
    setIsDetectingTech(true);
    try {
      const res = await apiDetectTechStack(cleanDomain);
      if (detectSeqRef.current !== seq) return;
      setDetectedTechStack(res.techStack);
      setSrvIpOrNode(res.ipOrNode);
      setDetectedHttpStatus(res.httpStatus);
    } catch (err) {
      if (detectSeqRef.current !== seq) return;
      setDetectedTechStack([]);
      setDetectedHttpStatus(null);
      setDetectError(err instanceof Error ? err.message : 'Gagal auto-detect tech stack');
    } finally {
      if (detectSeqRef.current === seq) {
        setIsDetectingTech(false);
      }
    }
  };

  const handleScopeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isLeader || isDeployingScope) return;
    const cleanDomain = srvDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (!cleanDomain) return;

    setIsDeployingScope(true);
    try {
      const ok = await onAddScopeServer({
        id: nextServerId,
        domain: cleanDomain,
        displayName: srvDisplayName.trim() || cleanDomain,
        ipOrNode: srvIpOrNode.trim() || 'AUTO-DETECT',
        environment: srvEnvironment,
        exposure: srvExposure,
        criticalityTier: srvCriticality,
        techStack: detectedTechStack,
        addedBy: 'GHZR',
        createdAt: new Date().toISOString().slice(0, 10),
      });
      if (ok !== false) {
        setSrvDomain('');
        setSrvDisplayName('');
        setDetectedTechStack([]);
        setDetectedHttpStatus(null);
        setSrvIpOrNode('AUTO-DETECT');
        setDetectError(null);
      }
    } finally {
      setIsDeployingScope(false);
    }
  };

  const tabs: Array<{ id: ConsoleTab; label: string }> = [
    { id: 'submit', label: 'Submit Report' },
    { id: 'scope', label: 'GHZR Scope' },
    { id: 'triage', label: 'Triage Findings' },
    ...(isLeader ? [{ id: 'audit' as const, label: 'Audit Log' }] : []),
  ];

  return (
    <div className="relative min-h-[100dvh] bg-[#050505] text-[#F4F4F0] pb-24">
      <div
        aria-hidden="true"
        className="noise-overlay pointer-events-none fixed inset-0 z-30 opacity-[0.024]"
      />

      {/* Dedicated Floating Dashboard Island Navbar (No Login Button Exposed) */}
      <header className="no-print fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-max">
        <nav
          aria-label="Hunters Dashboard Navigation"
          className="flex items-center justify-between gap-2 md:gap-4 rounded-full bg-[#0A0A0D]/85 backdrop-blur-2xl ring-1 ring-white/[0.12] px-2.5 py-2 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors duration-300 cursor-pointer"
            >
              <ArrowLeft size={14} weight="light" />
              <span className="hidden sm:inline">Homepage</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 pl-2 pr-2">
              <img
                src="/logo-h-monogram.png"
                alt="HUNTERS"
                className="h-6 w-6 object-contain brightness-125"
              />
              <span className="font-mono-code text-[11px] tracking-[0.18em] text-zinc-200 whitespace-nowrap">
                DASHBOARD
              </span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-1">
            {tabs.map((tab) => {
              const active = consoleTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => focusTabAndScroll(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-[background-color,color] duration-300 cursor-pointer ${
                    active
                      ? 'bg-[#F4F4F0] text-[#050505]'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-mono-code text-[10px] ring-1 ${
                dbStatus === 'connected'
                  ? 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/25'
                  : 'bg-amber-500/10 text-amber-300 ring-amber-500/25'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  dbStatus === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {dbStatus === 'connected' ? 'PG LIVE' : 'SYNC'}
            </span>

            {currentUser && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] ring-1 ring-white/[0.08] px-3 py-1.5 font-mono-code text-[11px] text-zinc-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {currentUser.positionTier === 'Leader' ? 'LDR' : 'MGT'} · {currentUser.hunter}
              </span>
            )}

            <button
              type="button"
              onClick={onExportMarkdown}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-100 cursor-pointer"
            >
              <Export size={14} weight="light" />
              <span className="hidden sm:inline">Export</span>
            </button>

            {currentUser && (
              <button
                type="button"
                onClick={onLogout}
                title={`Sign out (${currentUser.hunter})`}
                aria-label={`Sign out (${currentUser.hunter})`}
                className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-rose-500/20 ring-1 ring-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-rose-200 cursor-pointer"
              >
                <SignOut size={15} weight="light" />
              </button>
            )}
          </div>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 space-y-8">
        {/* Dashboard Header & Compact KPI Bar */}
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <Eyebrow tone="emerald">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-radar-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  HUNTERS OPERATIONS WORKSPACE
                </Eyebrow>
                <Eyebrow>
                  {isAuthenticated
                    ? `VERIFIED SESSION · ${currentUser?.hunter}`
                    : 'READ-ONLY MONITOR'}
                </Eyebrow>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight mt-4 text-[#F4F4F0]">
                Hunters Command Dashboard
              </h1>
              <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
                Workspace khusus tim untuk memantau serangan server real-time, mengelola target
                scope oleh <strong className="text-zinc-200">GHZR</strong>, serta mengirim report
                terautentikasi oleh <strong className="text-zinc-200">Wony</strong> &amp;{' '}
                <strong className="text-zinc-200">Vroo</strong>.
              </p>
            </div>

            {isAuthenticated && (
              <div className="flex flex-wrap gap-3">
                {isLeader && (
                  <IslandButton
                    variant="secondary"
                    size="sm"
                    onClick={() => focusTabAndScroll('scope')}
                    icon={<HardDrives size={14} weight="light" />}
                  >
                    GHZR Scope ({targetRisks.length})
                  </IslandButton>
                )}
                <IslandButton
                  variant="primary"
                  size="sm"
                  onClick={() => focusTabAndScroll('submit')}
                  icon={<Plus size={14} weight="light" />}
                >
                  Submit Report
                </IslandButton>
              </div>
            )}
          </div>

          <BezelCard className="mt-6" innerClassName="p-4 sm:p-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block">
                  Scope Servers
                </span>
                <span className="font-display text-2xl font-semibold text-white tabular-nums">
                  {targetRisks.length}
                </span>
              </div>
              <div className="sm:border-l sm:border-white/[0.06] sm:pl-4">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block">
                  Total Reports
                </span>
                <span className="font-display text-2xl font-semibold text-white tabular-nums">
                  {stats.total}
                </span>
              </div>
              <div className="sm:border-l sm:border-white/[0.06] sm:pl-4">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block">
                  Open Critical
                </span>
                <span className="font-display text-2xl font-semibold text-rose-400 tabular-nums">
                  {stats.openCriticalCount}
                </span>
              </div>
              <div className="sm:border-l sm:border-white/[0.06] sm:pl-4">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block">
                  Remediation Rate
                </span>
                <span className="font-display text-2xl font-semibold text-emerald-400 tabular-nums">
                  {stats.remediationRate}%
                </span>
              </div>
            </div>
          </BezelCard>
        </Reveal>

        {/* 3-Hunter Cards + Live Report Stream */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {hunterStats.map((item, idx) => {
              const isPulsing = activeHunterPulse === item.profile.id;
              const latestMine = findings.find((f) => f.hunter === item.profile.id) ?? null;

              return (
                <Reveal key={item.profile.id} delayMs={idx * 60}>
                  <BezelCard
                    className={
                      isPulsing ? 'ring-rose-500/50 bg-rose-500/[0.07]' : ''
                    }
                    innerClassName="p-5 relative overflow-hidden flex flex-col justify-between gap-4"
                  >
                    {isPulsing && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-rose-500/20 via-transparent to-sky-500/10 animate-highlight-sweep"
                      />
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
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
                          <h2 className="font-display text-2xl font-semibold text-white">
                            {item.profile.callsign}
                          </h2>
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

                      <div className="mt-4 flex items-baseline justify-between">
                        <div>
                          <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block">
                            Reports
                          </span>
                          <span
                            key={`${item.profile.id}-${item.totalFindings}`}
                            className={`font-display text-3xl font-semibold tabular-nums text-white ${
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
                    </div>

                    {latestMine ? (
                      <button
                        type="button"
                        onClick={() => onInspectFinding(latestMine.id)}
                        className="w-full text-left rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] ring-1 ring-white/[0.07] p-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono-code text-[10px] text-zinc-400">
                            {latestMine.id}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono-code text-[10px] text-rose-300">
                            <Terminal size={11} weight="light" />
                            PoC · {latestMine.cvssScore.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-200 line-clamp-2">{latestMine.title}</p>
                      </button>
                    ) : (
                      <div className="rounded-2xl bg-white/[0.02] ring-1 ring-white/[0.05] p-3">
                        <p className="text-xs text-zinc-500">
                          {item.profile.positionTier === 'Leader'
                            ? 'Scope governance ready.'
                            : 'Siap mengirim laporan.'}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
                      <span className="font-mono-code text-[10px] text-zinc-500">
                        Share {item.sharePct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTriageSearch(item.profile.id);
                          focusTabAndScroll('triage');
                        }}
                        className="inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <span>Filter Triage</span>
                        <ArrowUpRight size={12} weight="light" />
                      </button>
                    </div>
                  </BezelCard>
                </Reveal>
              );
            })}
          </div>

          <Reveal delayMs={120} className="lg:col-span-4">
            <BezelCard innerClassName="p-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <Pulse size={16} weight="light" className="text-emerald-400" />
                  <h2 className="text-sm font-medium text-zinc-100">Live Report Stream</h2>
                </div>
                <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                  Postgres Sync
                </span>
              </div>

              <div className="mt-3 space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {activityFeed.length === 0 ? (
                  <p className="py-12 text-center font-mono-code text-xs text-zinc-500">
                    STANDBY // NO EVENTS YET
                  </p>
                ) : (
                  activityFeed.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      disabled={!ev.findingId}
                      onClick={() => ev.findingId && onInspectFinding(ev.findingId)}
                      className={`w-full text-left rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-3 transition-colors ${
                        ev.findingId ? 'hover:bg-white/[0.055] cursor-pointer' : 'cursor-default'
                      } ${ev.isFresh ? 'animate-report-enter ring-rose-500/35 bg-rose-500/[0.06]' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-1.5">
                          <HunterBadge hunter={ev.hunter} />
                          {ev.severity && <SeverityBadge severity={ev.severity} />}
                        </div>
                        <span className="font-mono-code text-[10px] text-zinc-500">
                          {ev.timestamp}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-zinc-100 line-clamp-2">{ev.title}</p>
                      {ev.targetDomain && (
                        <p className="font-mono-code text-[10px] text-zinc-500 mt-1 truncate">
                          {ev.findingId ? `${ev.findingId} · ` : ''}
                          {ev.targetDomain}
                        </p>
                      )}
                    </button>
                  ))
                )}
              </div>
            </BezelCard>
          </Reveal>
        </div>

        {/* Live Scope Server Attack Monitor */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <HardDrives size={16} weight="light" className="text-zinc-300" />
              <span className="font-mono-code text-xs uppercase tracking-[0.18em] text-zinc-300">
                Live Target Server Attack Monitor
              </span>
            </div>
            <span className="font-mono-code text-[11px] text-zinc-500">
              Animasi serangan &amp; pengetikan laporan real-time muncul langsung saat operator melapor
            </span>
          </div>

          {targetRisks.length === 0 ? (
            <BezelCard innerClassName="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-rose-300 block">
                  GHZR SCOPE STANDBY
                </span>
                <p className="text-sm font-medium text-white mt-1">
                  Belum ada server scope aktif.
                </p>
              </div>
              {isLeader && (
                <IslandButton
                  variant="secondary"
                  size="sm"
                  onClick={() => focusTabAndScroll('scope')}
                >
                  Open GHZR Scope Tab
                </IslandButton>
              )}
            </BezelCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {targetRisks.map((tr) => (
                <ServerRackNode
                  key={tr.server.domain}
                  targetRisk={tr}
                  activeAttack={activeAttack}
                  canManageScope={isLeader}
                  onRemove={onRemoveScopeServer}
                  onRescan={onRescanScopeServer}
                  onInspectFinding={onInspectFinding}
                  onSelectServer={(domain) => {
                    setTriageSearch(domain);
                    focusTabAndScroll('triage');
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Tabbed Hunters Operations Console */}
        <div ref={consoleRef} className="pt-2">
          <BezelCard innerClassName="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.07]">
              <div>
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-emerald-300 block">
                  OPERATIONS CONSOLE
                </span>
                <h2 className="font-display text-2xl font-medium text-white mt-1">
                  {consoleTab === 'submit'
                    ? `Authenticated Report Submission (${nextFindingId})`
                    : consoleTab === 'scope'
                      ? `GHZR Server Scope Manager (${nextServerId})`
                      : consoleTab === 'audit'
                        ? 'PostgreSQL Security Audit Log'
                        : `Findings & PoC Triage (${triageList.length})`}
                </h2>
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] p-1.5">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setConsoleTab(tab.id)}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      consoleTab === tab.id
                        ? 'bg-[#F4F4F0] text-[#050505]'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {consoleTab === 'submit' && (
              !isAuthenticated ? (
                <div className="mt-6 rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.08] p-6 sm:p-8 flex items-start gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.1] flex items-center justify-center text-zinc-300 shrink-0">
                    <LockKey size={20} weight="light" />
                  </div>
                  <div>
                    <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-amber-300 block">
                      SESSION REQUIRED
                    </span>
                    <h3 className="text-base font-medium text-white mt-1">
                      Write Access Protected by PostgreSQL Session
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-xl leading-relaxed">
                      Dashboard dalam mode read-only monitor. Hanya operator terautentikasi
                      (<span className="font-mono-code text-zinc-200">GHZR</span>,{' '}
                      <span className="font-mono-code text-zinc-200">Vroo</span>,{' '}
                      <span className="font-mono-code text-zinc-200">Wony</span>) melalui gateway
                      internal yang dapat mengirim laporan kerentanan.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleReportSubmit} className="mt-6 space-y-6">
                  <div className="rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck size={16} weight="light" className="text-emerald-400" />
                      <span className="font-mono-code text-xs text-zinc-300">
                        Verified Server Identity:
                      </span>
                      <HunterBadge hunter={currentUser!.hunter} />
                      <span className="font-mono-code text-[11px] text-zinc-400">
                        ({currentUser!.positionTier})
                      </span>
                    </div>
                    <span className="font-mono-code text-[10px] text-zinc-500">
                      Anti-Spoofing Enforced
                    </span>
                  </div>

                  {targetRisks.length === 0 ? (
                    <div className="rounded-2xl bg-amber-500/10 ring-1 ring-amber-500/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-amber-200">
                        Belum ada target server di scope.{' '}
                        {isLeader
                          ? 'Tambahkan server scope di tab GHZR Scope.'
                          : 'Hubungi GHZR (Leader) untuk menambahkan target server.'}
                      </p>
                      {isLeader && (
                        <button
                          type="button"
                          onClick={() => setConsoleTab('scope')}
                          className="rounded-full bg-white text-[#050505] px-4 py-1.5 text-xs font-semibold cursor-pointer shrink-0"
                        >
                          Buka GHZR Scope
                        </button>
                      )}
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
                                className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 font-mono-code text-xs text-white focus:outline-none"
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
                                {(['Critical', 'High', 'Medium', 'Low'] as Severity[]).map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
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
                                onChange={(e) => setCategory(e.target.value as VulnerabilityCategory)}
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
                              placeholder="Jelaskan mekanisme kerentanan secara teknis..."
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
                              placeholder="Dampak keamanan atau kebocoran data"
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
                          Tersimpan ke PostgreSQL sebagai{' '}
                          <strong className="text-zinc-200">{currentUser!.hunter}</strong> &amp;
                          memicu animasi pada{' '}
                          <strong className="text-zinc-200">{targetDomain}</strong>
                        </span>

                        <IslandButton
                          type="submit"
                          variant="primary"
                          size="sm"
                          icon={<PaperPlaneTilt size={14} weight="light" />}
                        >
                          Launch Report
                        </IslandButton>
                      </div>
                    </>
                  )}
                </form>
              )
            )}

            {consoleTab === 'scope' && (
              <div className="mt-6">
                {!isLeader ? (
                  <div className="rounded-2xl bg-amber-500/10 ring-1 ring-amber-500/25 p-5 flex items-start gap-3 text-xs text-amber-200">
                    <LockKey size={18} weight="light" className="shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">GHZR Leader Privilege Required</p>
                      <p className="mt-1 text-amber-200/80">
                        {isAuthenticated
                          ? `Saat ini login sebagai ${currentUser?.hunter} (${currentUser?.positionTier}). Penambahan dan penghapusan server scope hanya diizinkan untuk GHZR (Leader).`
                          : 'Autentikasi sebagai GHZR (Leader) diperlukan untuk mengelola target server scope.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleScopeSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                        Target Domain / Host *
                      </label>
                      <input
                        required
                        type="text"
                        value={srvDomain}
                        onChange={(e) => {
                          setSrvDomain(e.target.value);
                          setDetectError(null);
                        }}
                        placeholder="contoh: example.com"
                        className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 font-mono-code text-xs text-white placeholder:text-zinc-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                        Server Display Name
                      </label>
                      <input
                        type="text"
                        value={srvDisplayName}
                        onChange={(e) => setSrvDisplayName(e.target.value)}
                        placeholder="Core API Gateway"
                        className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                        IP / Node Tag
                      </label>
                      <input
                        type="text"
                        value={srvIpOrNode}
                        onChange={(e) => setSrvIpOrNode(e.target.value)}
                        className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-2.5 font-mono-code text-xs text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                        Environment
                      </label>
                      <select
                        value={srvEnvironment}
                        onChange={(e) =>
                          setSrvEnvironment(e.target.value as ScopeServer['environment'])
                        }
                        className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-3.5 py-2.5 text-xs text-white focus:outline-none"
                      >
                        <option value="Production">Production</option>
                        <option value="Edge / API">Edge / API</option>
                        <option value="Staging">Staging</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] text-zinc-400 mb-1.5">
                        Exposure &amp; Criticality
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={srvExposure}
                          onChange={(e) =>
                            setSrvExposure(e.target.value as ScopeServer['exposure'])
                          }
                          className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-2.5 py-2.5 text-xs text-white focus:outline-none"
                        >
                          <option value="Public Internet">Public</option>
                          <option value="Partner API">Partner API</option>
                          <option value="Authenticated Portal">Auth Portal</option>
                        </select>
                        <select
                          value={srvCriticality}
                          onChange={(e) =>
                            setSrvCriticality(e.target.value as ScopeServer['criticalityTier'])
                          }
                          className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-2.5 py-2.5 text-xs text-white focus:outline-none"
                        >
                          <option value="Tier-0 Core">Tier-0 Core</option>
                          <option value="Tier-1 Revenue">Tier-1 Revenue</option>
                          <option value="Tier-2 Operational">Tier-2 Ops</option>
                        </select>
                      </div>
                    </div>

                    <div className="md:col-span-3 rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Cpu size={15} weight="light" className="text-sky-300" />
                          <span className="font-mono-code text-[11px] uppercase tracking-[0.16em] text-zinc-200">
                            Automatic Tech Stack Detection
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono-code text-[10px] ring-1 ${
                              isDetectingTech
                                ? 'bg-sky-500/15 text-sky-300 ring-sky-500/30'
                                : detectedTechStack.length > 0
                                  ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
                                  : 'bg-white/[0.04] text-zinc-400 ring-white/[0.08]'
                            }`}
                          >
                            {isDetectingTech
                              ? 'AUTO-SCANNING...'
                              : detectedTechStack.length > 0
                                ? `DETECTED${detectedHttpStatus ? ` · HTTP ${detectedHttpStatus}` : ''}`
                                : 'STANDBY — ketik domain untuk deteksi otomatis'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={handleAutoDetectTech}
                          disabled={!srvDomain.trim() || isDetectingTech}
                          className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 hover:bg-sky-500/25 ring-1 ring-sky-500/30 px-3 py-1 font-mono-code text-[10px] text-sky-300 disabled:opacity-40 cursor-pointer transition-colors"
                        >
                          <ArrowsClockwise
                            size={12}
                            weight="light"
                            className={isDetectingTech ? 'animate-spin' : ''}
                          />
                          <span>Re-scan</span>
                        </button>
                      </div>

                      {detectedTechStack.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {detectedTechStack.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-full bg-white/[0.06] ring-1 ring-white/[0.12] px-2.5 py-1 font-mono-code text-[11px] text-zinc-100"
                            >
                              {tech}
                            </span>
                          ))}
                          {srvIpOrNode && srvIpOrNode !== 'AUTO-DETECT' && (
                            <span className="rounded-full bg-emerald-500/10 ring-1 ring-emerald-500/25 px-2.5 py-1 font-mono-code text-[10px] text-emerald-300">
                              IP: {srvIpOrNode}
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="font-mono-code text-[11px] text-zinc-500">
                          Tech stack, CDN, framework, security headers, dan IP publik otomatis dipindai
                          saat mengetik domain maupun saat deploy ke server scope.
                        </p>
                      )}
                    </div>

                    {detectError && (
                      <div className="md:col-span-3 rounded-2xl bg-rose-500/10 ring-1 ring-rose-500/30 px-4 py-2.5 font-mono-code text-xs text-rose-200">
                        {detectError}
                      </div>
                    )}

                    <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-2">
                      <span className="font-mono-code text-[11px] text-zinc-500">
                        Server-side fingerprint otomatis mendeteksi header, CDN, framework &amp; IP
                        (SSRF-protected).
                      </span>
                      <IslandButton
                        type="submit"
                        variant="primary"
                        size="sm"
                        icon={<Plus size={14} weight="light" />}
                      >
                        {isDeployingScope ? 'Deploying & Fingerprinting...' : 'Deploy Server to Scope'}
                      </IslandButton>
                    </div>
                  </form>
                )}
              </div>
            )}

            {consoleTab === 'triage' && (
              <div className="mt-6 space-y-4">
                <div className="relative max-w-md">
                  <MagnifyingGlass
                    size={16}
                    weight="light"
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    type="text"
                    value={triageSearch}
                    onChange={(e) => setTriageSearch(e.target.value)}
                    placeholder="Filter temuan (ID, domain, hunter, severity)..."
                    className="w-full rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] pl-10 pr-4 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                </div>

                {triageList.length === 0 ? (
                  <p className="py-12 text-center font-mono-code text-xs text-zinc-500">
                    Belum ada laporan yang tersedia untuk ditriase.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {triageList.map((f) => (
                      <div
                        key={f.id}
                        className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="font-mono-code text-xs text-zinc-400">{f.id}</span>
                            <SeverityBadge severity={f.severity} />
                            <HunterBadge hunter={f.hunter} />
                            <StatusBadge status={f.status} />
                          </div>
                          <p className="text-sm font-medium text-white truncate">{f.title}</p>
                          <p className="font-mono-code text-xs text-zinc-500 truncate">
                            {f.targetDomain} — {f.endpoint}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {isAuthenticated && (
                            <select
                              aria-label={`Ubah status ${f.id}`}
                              value={f.status}
                              onChange={(e) =>
                                onUpdateStatus(f.id, e.target.value as FindingStatus)
                              }
                              className="rounded-full bg-[#0F0F13] ring-1 ring-white/[0.1] px-3 py-1.5 text-xs text-zinc-200 focus:outline-none cursor-pointer"
                            >
                              {STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          )}
                          <button
                            type="button"
                            onClick={() => onInspectFinding(f.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] px-3.5 py-1.5 font-mono-code text-xs text-white cursor-pointer"
                          >
                            <Terminal size={12} weight="light" />
                            <span>Inspect PoC</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {consoleTab === 'audit' && isLeader && (
              <div className="mt-6 space-y-3">
                {auditLogs.length === 0 ? (
                  <p className="py-12 text-center font-mono-code text-xs text-zinc-500">
                    Belum ada entri audit log.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.05]">
                    {auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-mono-code text-[10px] ring-1 ${
                                log.action.includes('FAIL') || log.action.includes('LOCK')
                                  ? 'bg-rose-500/15 text-rose-300 ring-rose-500/30'
                                  : 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/25'
                              }`}
                            >
                              {log.action}
                            </span>
                            <span className="font-mono-code text-xs text-zinc-200">
                              {log.actor}
                            </span>
                            <span className="font-mono-code text-[10px] text-zinc-500">
                              IP: {log.ipAddress}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 mt-1">{log.detail}</p>
                        </div>
                        <span className="font-mono-code text-[10px] text-zinc-500 shrink-0">
                          {log.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </BezelCard>
        </div>
      </main>
    </div>
  );
}

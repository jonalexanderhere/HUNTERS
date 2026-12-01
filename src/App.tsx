import { useEffect, useMemo, useRef, useState } from 'react';
import { LoginPage } from './components/auth/LoginPage';
import { FluidIslandNav } from './components/layout/FluidIslandNav';
import { FindingDrawer } from './components/modals/FindingDrawer';
import { Footer } from './components/sections/Footer';
import { HeroOverview } from './components/sections/HeroOverview';
import { HunterDashboardSection } from './components/sections/HunterDashboardSection';
import { HunterTeamSection } from './components/sections/HunterTeamSection';
import { ScopeSection } from './components/sections/ScopeSection';
import { TelemetryBento } from './components/sections/TelemetryBento';
import { TopRiskWebsites } from './components/sections/TopRiskWebsites';
import { VulnerabilityRegister } from './components/sections/VulnerabilityRegister';
import {
  ReportAlertBanner,
  type ActiveReportAlert,
} from './components/ui/ReportAlertBanner';
import {
  clearStoredSession,
  loadStoredSession,
  saveSession,
} from './data/authConfig';
import {
  computeHunterStats,
  computeOverallStats,
  computeTargetRisks,
  computeTimelineFromFindings,
  generateMarkdownReport,
  HUNTERS,
  INITIAL_ACTIVITY_EVENTS,
  INITIAL_SCOPE_SERVERS,
  INITIAL_VULNERABILITIES,
  OUT_OF_SCOPE_RULES,
  REPORT_META,
  SEVERITY_ORDER,
} from './data/reportData';
import type {
  ActiveServerAttack,
  ActivityEvent,
  AuthSession,
  FilterState,
  FindingStatus,
  HunterId,
  ScopeServer,
  Severity,
  Vulnerability,
} from './types/report';

const FINDINGS_KEY = 'hunters_findings_v3';
const SCOPES_KEY = 'hunters_scopes_v3';
const ACTIVITY_KEY = 'hunters_activity_v3';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  severity: 'All',
  hunter: 'All',
  status: 'All',
  targetDomain: 'All',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(loadStoredSession);
  const [showLoginPage, setShowLoginPage] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#login'
  );

  const [scopeServers, setScopeServers] = useState<ScopeServer[]>(() =>
    loadJson(SCOPES_KEY, INITIAL_SCOPE_SERVERS)
  );
  const [findings, setFindings] = useState<Vulnerability[]>(() =>
    loadJson(FINDINGS_KEY, INITIAL_VULNERABILITIES)
  );
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>(() =>
    loadJson(ACTIVITY_KEY, INITIAL_ACTIVITY_EVENTS)
  );

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [activeHunterPulse, setActiveHunterPulse] = useState<HunterId | null>(null);
  const [activeServerAttack, setActiveServerAttack] = useState<ActiveServerAttack | null>(null);
  const [reportPulseCount, setReportPulseCount] = useState(0);
  const [activeAlert, setActiveAlert] = useState<ActiveReportAlert | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const alertTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const rowTimerRef = useRef<number | null>(null);
  const attackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(FINDINGS_KEY, JSON.stringify(findings));
    } catch {
      // Ignore storage quota errors
    }
  }, [findings]);

  useEffect(() => {
    try {
      localStorage.setItem(SCOPES_KEY, JSON.stringify(scopeServers));
    } catch {
      // Ignore storage quota errors
    }
  }, [scopeServers]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activityFeed));
    } catch {
      // Ignore storage quota errors
    }
  }, [activityFeed]);

  useEffect(() => {
    return () => {
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      if (rowTimerRef.current) window.clearTimeout(rowTimerRef.current);
      if (attackTimerRef.current) window.clearTimeout(attackTimerRef.current);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  const triggerAlertBanner = (alert: ActiveReportAlert) => {
    setActiveAlert(alert);
    if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
    alertTimerRef.current = window.setTimeout(() => {
      setActiveAlert(null);
    }, 5500);
  };

  const triggerHunterPulse = (hunter: HunterId) => {
    setActiveHunterPulse(hunter);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setActiveHunterPulse(null);
    }, 3500);
  };

  const triggerFreshRow = (findingId: string) => {
    setRecentlyAddedId(findingId);
    if (rowTimerRef.current) window.clearTimeout(rowTimerRef.current);
    rowTimerRef.current = window.setTimeout(() => {
      setRecentlyAddedId(null);
    }, 6000);
  };

  const triggerServerAttack = (finding: Vulnerability) => {
    setActiveServerAttack({
      id: `ATK-${Date.now()}`,
      targetDomain: finding.targetDomain,
      hunter: finding.hunter,
      severity: finding.severity,
      findingId: finding.id,
      title: finding.title,
      endpoint: finding.endpoint,
      cvssScore: finding.cvssScore,
      startedAt: Date.now(),
    });
    if (attackTimerRef.current) window.clearTimeout(attackTimerRef.current);
    attackTimerRef.current = window.setTimeout(() => {
      setActiveServerAttack(null);
    }, 9500);
  };

  const overallStats = useMemo(() => computeOverallStats(findings), [findings]);
  const targetRisks = useMemo(
    () => computeTargetRisks(scopeServers, findings),
    [scopeServers, findings]
  );
  const hunterStats = useMemo(() => computeHunterStats(HUNTERS, findings), [findings]);
  const timelineSeries = useMemo(() => computeTimelineFromFindings(findings), [findings]);

  const filteredFindings = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return findings
      .filter((item) => {
        if (filters.severity !== 'All' && item.severity !== filters.severity) return false;
        if (filters.hunter !== 'All' && item.hunter !== filters.hunter) return false;
        if (filters.status !== 'All' && item.status !== filters.status) return false;
        if (filters.targetDomain !== 'All' && item.targetDomain !== filters.targetDomain) {
          return false;
        }
        if (q) {
          const hay =
            `${item.id} ${item.title} ${item.targetDomain} ${item.endpoint} ${item.cwe} ${item.category} ${item.hunter}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity] ||
          b.cvssScore - a.cvssScore
      );
  }, [findings, filters]);

  const selectedFinding = useMemo(
    () => findings.find((f) => f.id === selectedFindingId) ?? null,
    [findings, selectedFindingId]
  );

  const nextFindingId = useMemo(() => {
    const nextNum = findings.length + 1;
    return `HNT-2026-${String(nextNum).padStart(3, '0')}`;
  }, [findings.length]);

  const nextServerId = useMemo(() => {
    const nextNum = scopeServers.length + 1;
    return `SRV-${String(nextNum).padStart(2, '0')}`;
  }, [scopeServers.length]);

  const scrollToFindings = () => {
    const el = document.getElementById('findings');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleGoToScope = () => {
    const el = document.getElementById('scope');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleGoToSubmitReport = () => {
    const el = document.getElementById('hunters-submit');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleLogin = (newSession: AuthSession, remember: boolean) => {
    saveSession(newSession, remember);
    setSession(newSession);
    setShowLoginPage(false);
    if (window.location.hash === '#login') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    triggerHunterPulse(newSession.hunter);
    pushActivity({
      id: `ACT-${Date.now()}`,
      type: 'system',
      hunter: newSession.hunter,
      title: `${newSession.hunter} (${newSession.positionTier}) authenticated`,
      timestamp: 'Just now',
      isFresh: true,
    });
    triggerAlertBanner({
      id: `ALERT-${Date.now()}`,
      label: `${newSession.positionTier.toUpperCase()} AUTHENTICATED`,
      title: `Welcome back, ${newSession.hunter} — ${newSession.role}`,
      hunter: newSession.hunter,
    });
  };

  const handleLogout = () => {
    clearStoredSession();
    setSession(null);
    setShowLoginPage(false);
    showToast('Sesi operator keluar — dashboard tetap terbuka untuk pemantauan');
  };

  const handleFilterBySeverity = (severity: Severity) => {
    setFilters((prev) => ({
      ...prev,
      severity: prev.severity === severity ? 'All' : severity,
    }));
    scrollToFindings();
  };

  const handleSelectTarget = (domain: string) => {
    setFilters((prev) => ({ ...prev, targetDomain: domain }));
    scrollToFindings();
  };

  const handleFilterByHunter = (hunter: HunterId) => {
    setFilters((prev) => ({ ...prev, hunter }));
    scrollToFindings();
  };

  const pushActivity = (event: ActivityEvent) => {
    setActivityFeed((prev) => [event, ...prev.map((e) => ({ ...e, isFresh: false }))].slice(0, 15));
  };

  const handleAddScopeServer = (newServer: ScopeServer) => {
    if (scopeServers.some((s) => s.domain === newServer.domain)) {
      showToast(`Server ${newServer.domain} sudah terdaftar di scope`);
      return;
    }
    setScopeServers((prev) => [newServer, ...prev]);
    triggerHunterPulse('GHZR');
    pushActivity({
      id: `ACT-${Date.now()}`,
      type: 'scope-change',
      hunter: 'GHZR',
      title: `Deployed scope server ${newServer.domain}`,
      targetDomain: newServer.domain,
      timestamp: 'Just now',
      isFresh: true,
    });
    triggerAlertBanner({
      id: `ALERT-${Date.now()}`,
      label: 'GHZR SCOPE UPDATED',
      title: `Target server ${newServer.domain} (${newServer.criticalityTier}) aktif di scope`,
      hunter: 'GHZR',
    });
  };

  const handleRemoveScopeServer = (domain: string) => {
    setScopeServers((prev) => prev.filter((s) => s.domain !== domain));
    showToast(`Server ${domain} dihapus dari scope`);
  };

  const handleAddFinding = (newFinding: Vulnerability) => {
    setFindings((prev) => [newFinding, ...prev]);
    setReportPulseCount((c) => c + 1);
    triggerHunterPulse(newFinding.hunter);
    triggerFreshRow(newFinding.id);
    triggerServerAttack(newFinding);

    pushActivity({
      id: `ACT-${Date.now()}`,
      type: 'new-report',
      hunter: newFinding.hunter,
      findingId: newFinding.id,
      title: newFinding.title,
      targetDomain: newFinding.targetDomain,
      severity: newFinding.severity,
      status: newFinding.status,
      timestamp: 'Just now',
      isFresh: true,
    });

    triggerAlertBanner({
      id: `ALERT-${Date.now()}`,
      label: `LIVE REPORT · ${newFinding.hunter.toUpperCase()}`,
      title: `${newFinding.title} (${newFinding.targetDomain})`,
      hunter: newFinding.hunter,
      severity: newFinding.severity,
      findingId: newFinding.id,
    });
  };

  const handleUpdateStatus = (id: string, status: FindingStatus) => {
    const target = findings.find((f) => f.id === id);
    setFindings((prev) => prev.map((f) => (f.id === id ? { ...f, status } : f)));
    setReportPulseCount((c) => c + 1);

    if (target) {
      triggerHunterPulse(target.hunter);
      pushActivity({
        id: `ACT-${Date.now()}`,
        type: 'status-change',
        hunter: target.hunter,
        findingId: target.id,
        title: `${target.id} status updated to ${status}`,
        targetDomain: target.targetDomain,
        severity: target.severity,
        status,
        timestamp: 'Just now',
        isFresh: true,
      });

      triggerAlertBanner({
        id: `ALERT-${Date.now()}`,
        label: `STATUS UPDATED · ${status.toUpperCase()}`,
        title: target.title,
        hunter: target.hunter,
        severity: target.severity,
        findingId: target.id,
      });
    }
  };

  const handleExportMarkdown = () => {
    const markdown = generateMarkdownReport(
      REPORT_META,
      findings,
      targetRisks,
      hunterStats
    );
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${REPORT_META.reportId}-HUNTERS.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    triggerAlertBanner({
      id: `ALERT-${Date.now()}`,
      label: 'REPORT EXPORTED',
      title: `Advisory Markdown ${REPORT_META.reportId}-HUNTERS.md siap diunduh`,
      hunter: session?.hunter ?? 'GHZR',
    });
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleResetAllData = () => {
    setFindings(INITIAL_VULNERABILITIES);
    setScopeServers(INITIAL_SCOPE_SERVERS);
    setActivityFeed(INITIAL_ACTIVITY_EVENTS);
    setFilters(DEFAULT_FILTERS);
    setRecentlyAddedId(null);
    setActiveHunterPulse(null);
    setActiveServerAttack(null);
    setActiveAlert(null);
    try {
      localStorage.removeItem(FINDINGS_KEY);
      localStorage.removeItem(SCOPES_KEY);
      localStorage.removeItem(ACTIVITY_KEY);
    } catch {
      // ignore
    }
    showToast('Seluruh data scope & laporan dibersihkan');
  };

  if (showLoginPage) {
    return (
      <LoginPage
        onAuthenticated={handleLogin}
        onBackToDashboard={() => {
          setShowLoginPage(false);
          if (window.location.hash === '#login') {
            window.history.replaceState(null, '', window.location.pathname);
          }
        }}
      />
    );
  }

  return (
    <div className="relative min-h-[100dvh] bg-[#050505] text-[#F4F4F0]">
      {/* Fixed Ultra-Subtle Grain Overlay */}
      <div
        aria-hidden="true"
        className="noise-overlay pointer-events-none fixed inset-0 z-30 opacity-[0.024]"
      />

      <FluidIslandNav
        currentUser={session}
        onExportMarkdown={handleExportMarkdown}
        onPrintReport={handlePrintReport}
        onGoToSubmitReport={handleGoToSubmitReport}
        onOpenLogin={() => setShowLoginPage(true)}
        onLogout={handleLogout}
      />

      <main className="relative z-10">
        <HeroOverview
          meta={REPORT_META}
          stats={overallStats}
          scopedTargetsCount={scopeServers.length}
          onInspectFindings={scrollToFindings}
          onExportBrief={handleExportMarkdown}
        />

        <HunterDashboardSection
          hunterStats={hunterStats}
          targetRisks={targetRisks}
          findings={findings}
          activityFeed={activityFeed}
          activeHunterPulse={activeHunterPulse}
          activeAttack={activeServerAttack}
          nextFindingId={nextFindingId}
          defaultHunter={session?.hunter ?? 'Wony'}
          onSubmitReport={handleAddFinding}
          onInspectFinding={(id) => setSelectedFindingId(id)}
          onFilterByHunter={handleFilterByHunter}
          onSelectTarget={handleSelectTarget}
          onGoToScope={handleGoToScope}
        />

        <TelemetryBento
          stats={overallStats}
          timeline={timelineSeries}
          pulseKey={reportPulseCount}
          onFilterBySeverity={handleFilterBySeverity}
        />

        <TopRiskWebsites
          targets={targetRisks}
          onSelectTarget={handleSelectTarget}
          onGoToScope={handleGoToScope}
        />

        <ScopeSection
          targetRisks={targetRisks}
          outOfScopeRules={OUT_OF_SCOPE_RULES}
          activeAttack={activeServerAttack}
          currentUser={session}
          nextServerId={nextServerId}
          onAddScopeServer={handleAddScopeServer}
          onRemoveScopeServer={handleRemoveScopeServer}
          onInspectFinding={(id) => setSelectedFindingId(id)}
          onSelectTarget={handleSelectTarget}
        />

        <VulnerabilityRegister
          findings={findings}
          filteredFindings={filteredFindings}
          filters={filters}
          recentlyAddedId={recentlyAddedId}
          onUpdateFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          onSelectFinding={(id) => setSelectedFindingId(id)}
        />

        <HunterTeamSection
          hunterStats={hunterStats}
          activeHunterPulse={activeHunterPulse}
          onFilterByHunter={handleFilterByHunter}
        />
      </main>

      <Footer
        meta={REPORT_META}
        onExportMarkdown={handleExportMarkdown}
        onPrintReport={handlePrintReport}
        onResetDemoData={handleResetAllData}
      />

      <FindingDrawer
        finding={selectedFinding}
        onClose={() => setSelectedFindingId(null)}
        onUpdateStatus={handleUpdateStatus}
        onNotify={showToast}
      />

      <ReportAlertBanner
        alert={activeAlert}
        onInspectFinding={(id) => setSelectedFindingId(id)}
        onDismiss={() => setActiveAlert(null)}
      />

      {toast && !activeAlert && (
        <div
          role="status"
          className="no-print fixed bottom-6 right-6 z-50 rounded-full bg-[#121217]/95 backdrop-blur-xl ring-1 ring-white/[0.14] px-5 py-2.5 font-mono-code text-xs text-zinc-100 shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

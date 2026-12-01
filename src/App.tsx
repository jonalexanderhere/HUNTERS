import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LoginPage } from './components/auth/LoginPage';
import { FluidIslandNav } from './components/layout/FluidIslandNav';
import { FindingDrawer } from './components/modals/FindingDrawer';
import { Footer } from './components/sections/Footer';
import { HeroOverview } from './components/sections/HeroOverview';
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
import {
  apiAddFinding,
  apiAddScopeServer,
  apiClearAllData,
  apiFetchAuditLogs,
  apiFetchSession,
  apiLogout,
  apiRemoveScopeServer,
  apiRescanScopeServer,
  apiUpdateFindingStatus,
  fetchDbState,
} from './lib/api';
import { HuntersDashboardPage } from './pages/HuntersDashboardPage';
import type {
  ActiveServerAttack,
  ActivityEvent,
  AuditLogEntry,
  AuthSession,
  FilterState,
  FindingStatus,
  HunterId,
  ScopeServer,
  Severity,
  Vulnerability,
} from './types/report';

type AppRoute = 'home' | 'dashboard' | 'ops-portal';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  severity: 'All',
  hunter: 'All',
  status: 'All',
  targetDomain: 'All',
};

function getRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  if (window.location.pathname.startsWith('/ops-portal')) {
    return 'ops-portal';
  }
  if (window.location.pathname.startsWith('/dashboard')) {
    return 'dashboard';
  }
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(getRouteFromLocation);
  const [session, setSession] = useState<AuthSession | null>(null);

  const [scopeServers, setScopeServers] = useState<ScopeServer[]>(INITIAL_SCOPE_SERVERS);
  const [findings, setFindings] = useState<Vulnerability[]>(INITIAL_VULNERABILITIES);
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>(INITIAL_ACTIVITY_EVENTS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [dbStatus, setDbStatus] = useState<'connecting' | 'connected' | 'offline'>('connecting');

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
  const initialLoadedRef = useRef(false);
  const knownFindingIdsRef = useRef<Set<string>>(new Set());
  const isSyncingRef = useRef(false);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const path =
      nextRoute === 'dashboard'
        ? '/dashboard'
        : nextRoute === 'ops-portal'
          ? '/ops-portal'
          : '/';
    if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState(null, '', path);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(getRouteFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const triggerAlertBanner = useCallback((alert: ActiveReportAlert) => {
    setActiveAlert(alert);
    if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
    alertTimerRef.current = window.setTimeout(() => {
      setActiveAlert(null);
    }, 5500);
  }, []);

  const triggerHunterPulse = useCallback((hunter: HunterId) => {
    setActiveHunterPulse(hunter);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setActiveHunterPulse(null);
    }, 3500);
  }, []);

  const triggerFreshRow = useCallback((findingId: string) => {
    setRecentlyAddedId(findingId);
    if (rowTimerRef.current) window.clearTimeout(rowTimerRef.current);
    rowTimerRef.current = window.setTimeout(() => {
      setRecentlyAddedId(null);
    }, 6000);
  }, []);

  const triggerServerAttack = useCallback((finding: Vulnerability) => {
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
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiFetchSession();
      setSession(res.authenticated ? res.operator : null);
    } catch {
      setSession(null);
    }
  }, []);

  const refreshAuditLogs = useCallback(async () => {
    if (session?.positionTier !== 'Leader') return;
    try {
      const res = await apiFetchAuditLogs();
      setAuditLogs(res.logs);
    } catch {
      // ignore if unauthorized
    }
  }, [session?.positionTier]);

  const syncFromDb = useCallback(async () => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    try {
      const state = await fetchDbState();
      setDbStatus('connected');
      setScopeServers(state.scopeServers);
      setFindings(state.findings);
      setActivityFeed(state.activityFeed);

      if (!initialLoadedRef.current) {
        initialLoadedRef.current = true;
        knownFindingIdsRef.current = new Set(state.findings.map((f) => f.id));
        return;
      }

      const incomingNew = state.findings.filter(
        (f) => !knownFindingIdsRef.current.has(f.id)
      );
      if (incomingNew.length > 0) {
        const newest = incomingNew[0];
        for (const f of incomingNew) {
          knownFindingIdsRef.current.add(f.id);
        }
        setReportPulseCount((c) => c + 1);
        triggerHunterPulse(newest.hunter);
        triggerFreshRow(newest.id);
        triggerServerAttack(newest);
        triggerAlertBanner({
          id: `ALERT-${Date.now()}`,
          label: `LIVE REPORT · ${newest.hunter.toUpperCase()}`,
          title: `${newest.title} (${newest.targetDomain})`,
          hunter: newest.hunter,
          severity: newest.severity,
          findingId: newest.id,
        });
      }
    } catch {
      setDbStatus('offline');
    } finally {
      isSyncingRef.current = false;
    }
  }, [triggerAlertBanner, triggerFreshRow, triggerHunterPulse, triggerServerAttack]);

  useEffect(() => {
    void refreshSession();
    void syncFromDb();
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void syncFromDb();
    }, 12000);

    return () => {
      window.clearInterval(timer);
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      if (rowTimerRef.current) window.clearTimeout(rowTimerRef.current);
      if (attackTimerRef.current) window.clearTimeout(attackTimerRef.current);
    };
  }, [refreshSession, syncFromDb]);

  useEffect(() => {
    if (session?.positionTier === 'Leader') {
      void refreshAuditLogs();
    } else {
      setAuditLogs([]);
    }
  }, [session, refreshAuditLogs]);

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
    const maxExisting = findings.reduce((max, f) => {
      const m = f.id.match(/(\d+)$/);
      const num = m ? Number(m[1]) : 0;
      return Math.max(max, num);
    }, 0);
    return `HNT-2026-${String(Math.max(findings.length + 1, maxExisting + 1)).padStart(3, '0')}`;
  }, [findings]);

  const nextServerId = useMemo(() => {
    const maxExisting = scopeServers.reduce((max, s) => {
      const m = s.id.match(/(\d+)$/);
      const num = m ? Number(m[1]) : 0;
      return Math.max(max, num);
    }, 0);
    return `SRV-${String(Math.max(scopeServers.length + 1, maxExisting + 1)).padStart(2, '0')}`;
  }, [scopeServers]);

  const scrollToFindings = () => {
    const el = document.getElementById('findings');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pushActivity = (event: ActivityEvent) => {
    setActivityFeed((prev) => [event, ...prev.map((e) => ({ ...e, isFresh: false }))].slice(0, 20));
  };

  const handleLogin = (newSession: AuthSession) => {
    setSession(newSession);
    navigate('dashboard');
    triggerHunterPulse(newSession.hunter);
    void syncFromDb();
    triggerAlertBanner({
      id: `ALERT-${Date.now()}`,
      label: `${newSession.positionTier.toUpperCase()} AUTHENTICATED`,
      title: `Welcome back, ${newSession.hunter} — ${newSession.role}`,
      hunter: newSession.hunter,
    });
  };

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch {
      // ignore network error on logout
    }
    setSession(null);
    setAuditLogs([]);
    showToast('Sesi operator keluar & cookie dicabut');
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

  const handleAddScopeServer = async (newServer: ScopeServer): Promise<boolean> => {
    if (scopeServers.some((s) => s.domain === newServer.domain)) {
      showToast(`Server ${newServer.domain} sudah terdaftar di scope`);
      return false;
    }

    try {
      const res = await apiAddScopeServer(newServer);
      setDbStatus('connected');
      setScopeServers((prev) => [res.server, ...prev]);
      pushActivity(res.activity);
      triggerHunterPulse('GHZR');
      void refreshAuditLogs();
      triggerAlertBanner({
        id: `ALERT-${Date.now()}`,
        label: 'GHZR SCOPE SAVED TO POSTGRES',
        title: `Target server ${res.server.domain} (${res.server.techStack.slice(0, 3).join(', ')}) aktif di scope`,
        hunter: 'GHZR',
      });
      return true;
    } catch (err) {
      showToast(
        err instanceof Error ? `Gagal menyimpan server: ${err.message}` : 'Gagal menyimpan server'
      );
      return false;
    }
  };

  const handleRescanScopeServer = async (domain: string): Promise<void> => {
    try {
      const res = await apiRescanScopeServer(domain);
      setDbStatus('connected');
      setScopeServers((prev) =>
        prev.map((s) => (s.domain === res.server.domain ? res.server : s))
      );
      pushActivity(res.activity);
      triggerHunterPulse('GHZR');
      void refreshAuditLogs();
      triggerAlertBanner({
        id: `ALERT-${Date.now()}`,
        label: 'TECH STACK AUTO-DETECTED',
        title: `${res.server.domain}: ${res.server.techStack.join(', ')}`,
        hunter: 'GHZR',
      });
    } catch (err) {
      showToast(
        err instanceof Error
          ? `Gagal auto-detect tech stack: ${err.message}`
          : 'Gagal auto-detect tech stack'
      );
    }
  };

  const handleRemoveScopeServer = async (domain: string) => {
    try {
      await apiRemoveScopeServer(domain);
      setScopeServers((prev) => prev.filter((s) => s.domain !== domain));
      void refreshAuditLogs();
      showToast(`Server ${domain} dihapus dari scope PostgreSQL`);
    } catch (err) {
      showToast(
        err instanceof Error ? `Gagal menghapus server: ${err.message}` : 'Gagal menghapus server'
      );
    }
  };

  const handleAddFinding = async (newFinding: Vulnerability) => {
    try {
      knownFindingIdsRef.current.add(newFinding.id);
      const res = await apiAddFinding(newFinding);
      setDbStatus('connected');
      setFindings((prev) => [res.finding, ...prev]);
      setReportPulseCount((c) => c + 1);
      triggerHunterPulse(res.finding.hunter);
      triggerFreshRow(res.finding.id);
      triggerServerAttack(res.finding);
      pushActivity(res.activity);
      void refreshAuditLogs();

      triggerAlertBanner({
        id: `ALERT-${Date.now()}`,
        label: `LIVE REPORT · ${res.finding.hunter.toUpperCase()}`,
        title: `${res.finding.title} (${res.finding.targetDomain})`,
        hunter: res.finding.hunter,
        severity: res.finding.severity,
        findingId: res.finding.id,
      });
    } catch (err) {
      knownFindingIdsRef.current.delete(newFinding.id);
      showToast(
        err instanceof Error ? `Gagal menyimpan laporan: ${err.message}` : 'Gagal menyimpan laporan'
      );
    }
  };

  const handleUpdateStatus = async (id: string, status: FindingStatus) => {
    try {
      const res = await apiUpdateFindingStatus(id, status);
      setDbStatus('connected');
      setFindings((prev) => prev.map((f) => (f.id === id ? res.finding : f)));
      setReportPulseCount((c) => c + 1);
      triggerHunterPulse(res.finding.hunter);
      pushActivity(res.activity);
      void refreshAuditLogs();

      triggerAlertBanner({
        id: `ALERT-${Date.now()}`,
        label: `STATUS UPDATED · ${status.toUpperCase()}`,
        title: res.finding.title,
        hunter: res.finding.hunter,
        severity: res.finding.severity,
        findingId: res.finding.id,
      });
    } catch (err) {
      showToast(
        err instanceof Error ? `Gagal update status: ${err.message}` : 'Gagal update status'
      );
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

  const handleResetAllData = async () => {
    try {
      await apiClearAllData();
      knownFindingIdsRef.current.clear();
      setFindings([]);
      setScopeServers([]);
      setActivityFeed([]);
      setFilters(DEFAULT_FILTERS);
      setRecentlyAddedId(null);
      setActiveHunterPulse(null);
      setActiveServerAttack(null);
      setActiveAlert(null);
      void refreshAuditLogs();
      showToast('Seluruh data scope & laporan di PostgreSQL dibersihkan');
    } catch (err) {
      showToast(
        err instanceof Error ? `Gagal membersihkan database: ${err.message}` : 'Gagal membersihkan database'
      );
    }
  };

  return (
    <>
      {route === 'ops-portal' ? (
        <LoginPage
          onAuthenticated={handleLogin}
          onBackToDashboard={() => navigate('home')}
        />
      ) : route === 'dashboard' ? (
        <HuntersDashboardPage
          currentUser={session}
          dbStatus={dbStatus}
          stats={overallStats}
          hunterStats={hunterStats}
          targetRisks={targetRisks}
          findings={findings}
          activityFeed={activityFeed}
          auditLogs={auditLogs}
          activeHunterPulse={activeHunterPulse}
          activeAttack={activeServerAttack}
          nextFindingId={nextFindingId}
          nextServerId={nextServerId}
          onGoHome={() => navigate('home')}
          onLogout={handleLogout}
          onExportMarkdown={handleExportMarkdown}
          onSubmitReport={handleAddFinding}
          onAddScopeServer={handleAddScopeServer}
          onRescanScopeServer={handleRescanScopeServer}
          onRemoveScopeServer={handleRemoveScopeServer}
          onUpdateStatus={handleUpdateStatus}
          onInspectFinding={(id) => setSelectedFindingId(id)}
          onRefreshAuditLogs={refreshAuditLogs}
        />
      ) : (
        <div className="relative min-h-[100dvh] bg-[#050505] text-[#F4F4F0]">
          <div
            aria-hidden="true"
            className="noise-overlay pointer-events-none fixed inset-0 z-30 opacity-[0.024]"
          />

          <FluidIslandNav
            currentUser={session}
            onExportMarkdown={handleExportMarkdown}
            onPrintReport={handlePrintReport}
            onOpenDashboard={() => navigate('dashboard')}
            onLogout={handleLogout}
          />

          <main className="relative z-10">
            <HeroOverview
              meta={REPORT_META}
              stats={overallStats}
              scopedTargetsCount={scopeServers.length}
              isAuthenticated={Boolean(session)}
              onInspectFindings={scrollToFindings}
              onOpenDashboard={() => navigate('dashboard')}
              onExportBrief={handleExportMarkdown}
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
              onGoToScope={session ? () => navigate('dashboard') : undefined}
            />

            <ScopeSection
              readOnly
              targetRisks={targetRisks}
              outOfScopeRules={OUT_OF_SCOPE_RULES}
              activeAttack={activeServerAttack}
              currentUser={session}
              nextServerId={nextServerId}
              onInspectFinding={(id) => setSelectedFindingId(id)}
              onSelectTarget={handleSelectTarget}
              onOpenDashboard={session ? () => navigate('dashboard') : undefined}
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
            dbStatus={dbStatus}
            isLeader={session?.positionTier === 'Leader' && session?.hunter === 'GHZR'}
            onExportMarkdown={handleExportMarkdown}
            onPrintReport={handlePrintReport}
            onResetDemoData={handleResetAllData}
          />
        </div>
      )}

      <FindingDrawer
        finding={selectedFinding}
        canMutateStatus={Boolean(session)}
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
    </>
  );
}

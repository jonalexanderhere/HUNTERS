import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArchiveFooter } from './components/archive/ArchiveFooter';
import { ArchiveHero } from './components/archive/ArchiveHero';
import { ArchiveNav } from './components/archive/ArchiveNav';
import { BookmarksDrawer } from './components/archive/BookmarksDrawer';
import { BypassLibraryHub } from './components/archive/BypassLibraryHub';
import { CommandSearchModal } from './components/archive/CommandSearchModal';
import { CveLibraryHub } from './components/archive/CveLibraryHub';
import { DisclosedReportReaderView } from './components/archive/DisclosedReportReaderView';
import { DisclosedReportsHub } from './components/archive/DisclosedReportsHub';
import { LabWriteupReaderView } from './components/archive/LabWriteupReaderView';
import { LabWriteupsHub } from './components/archive/LabWriteupsHub';
import { PassageExplorerSection } from './components/archive/PassageExplorerSection';
import { ProgramsDirectoryHub } from './components/archive/ProgramsDirectoryHub';
import { TopicDirectorySection } from './components/archive/TopicDirectorySection';
import { WriteupReaderView } from './components/archive/WriteupReaderView';
import {
  loadArchiveCatalog,
  loadBypasses,
  loadCommunityWriteups,
  loadCveLibrary,
  loadDisclosedReportDetail,
  loadLabWriteupDetail,
  loadLabWriteupsIndex,
  loadPrograms,
  loadReportsIndex,
  loadSearchIndex,
  loadTopicDetail,
  loadVulnClasses,
  readStoredBookmarks,
  writeStoredBookmarks,
} from './lib/archiveApi';
import type {
  ArchiveCatalog,
  ArchiveCategory,
  ArchivePassage,
  ArchiveSearchEntry,
  ArchiveTopicDetail,
  ArchiveTopicSummary,
  BypassCategoryEntry,
  CommunityWriteupsBundle,
  CveLibraryBundle,
  DisclosedReportDetail,
  LabWriteupDetail,
  LabWriteupsIndexBundle,
  PortalTab,
  ProgramsBundle,
  ReportsIndexBundle,
  SavedBookmark,
  VulnClassEntry,
} from './types/archive';

interface RouteState {
  tab: PortalTab;
  topicSlug: string | null;
  passageNumber: number | null;
  reportId: number | null;
  labSlug: string | null;
  labShard?: number;
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') {
    return {
      tab: 'payloads',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
    };
  }
  const pathname = window.location.pathname;

  const wuMatch = pathname.match(/^\/wu\/([^/]+)/);
  if (wuMatch) {
    const hashMatch = window.location.hash.match(/^#p-(\d+)$/);
    return {
      tab: 'payloads',
      topicSlug: decodeURIComponent(wuMatch[1]),
      passageNumber: hashMatch ? Number(hashMatch[1]) : null,
      reportId: null,
      labSlug: null,
    };
  }

  const labMatch = pathname.match(/^\/lab\/([^/]+)/);
  if (labMatch) {
    return {
      tab: 'labs',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: decodeURIComponent(labMatch[1]),
    };
  }

  const repMatch = pathname.match(/^\/report\/(\d+)/);
  if (repMatch) {
    return {
      tab: 'reports',
      topicSlug: null,
      passageNumber: null,
      reportId: Number(repMatch[1]),
      labSlug: null,
    };
  }

  if (pathname.startsWith('/labs')) {
    return { tab: 'labs', topicSlug: null, passageNumber: null, reportId: null, labSlug: null };
  }
  if (pathname.startsWith('/reports') || pathname.startsWith('/browse')) {
    return { tab: 'reports', topicSlug: null, passageNumber: null, reportId: null, labSlug: null };
  }
  if (pathname.startsWith('/bypasses')) {
    return { tab: 'bypasses', topicSlug: null, passageNumber: null, reportId: null, labSlug: null };
  }
  if (pathname.startsWith('/cves')) {
    return { tab: 'cves', topicSlug: null, passageNumber: null, reportId: null, labSlug: null };
  }
  if (pathname.startsWith('/programs')) {
    return { tab: 'programs', topicSlug: null, passageNumber: null, reportId: null, labSlug: null };
  }

  return { tab: 'payloads', topicSlug: null, passageNumber: null, reportId: null, labSlug: null };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(parseRouteFromLocation);
  const [lastHubTab, setLastHubTab] = useState<PortalTab>('payloads');

  const [catalog, setCatalog] = useState<ArchiveCatalog | null>(null);
  const [searchEntries, setSearchEntries] = useState<ArchiveSearchEntry[]>([]);
  const [searchLoading, setSearchLoading] = useState(true);

  const [labBundle, setLabBundle] = useState<LabWriteupsIndexBundle | null>(null);
  const [communityBundle, setCommunityBundle] = useState<CommunityWriteupsBundle | null>(null);
  const [classes, setClasses] = useState<VulnClassEntry[]>([]);
  const [reportsBundle, setReportsBundle] = useState<ReportsIndexBundle | null>(null);
  const [bypasses, setBypasses] = useState<BypassCategoryEntry[]>([]);
  const [cveBundle, setCveBundle] = useState<CveLibraryBundle | null>(null);
  const [programsBundle, setProgramsBundle] = useState<ProgramsBundle | null>(null);
  const [hubsLoading, setHubsLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<ArchiveCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeTopic, setActiveTopic] = useState<ArchiveTopicDetail | null>(null);
  const [topicLoading, setTopicLoading] = useState(false);
  const [topicError, setTopicError] = useState<string | null>(null);

  const [activeLabDetail, setActiveLabDetail] = useState<LabWriteupDetail | null>(null);
  const [labDetailLoading, setLabDetailLoading] = useState(false);

  const [activeReportDetail, setActiveReportDetail] = useState<DisclosedReportDetail | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const [commandSearchOpen, setCommandSearchOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>(() => readStoredBookmarks());
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  useEffect(() => {
    writeStoredBookmarks(bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    loadArchiveCatalog()
      .then((data) => setCatalog(data))
      .catch(() => showToast('Gagal memuat katalog write-up'));

    loadSearchIndex()
      .then((entries) => setSearchEntries(entries))
      .catch(() => {})
      .finally(() => setSearchLoading(false));

    Promise.all([
      loadLabWriteupsIndex().catch(() => null),
      loadCommunityWriteups().catch(() => null),
      loadVulnClasses().catch(() => []),
      loadReportsIndex().catch(() => null),
      loadBypasses().catch(() => []),
      loadCveLibrary().catch(() => null),
      loadPrograms().catch(() => null),
    ])
      .then(([labs, comm, cls, reps, byp, cve, prog]) => {
        setLabBundle(labs);
        setCommunityBundle(comm);
        setClasses(cls);
        setReportsBundle(reps);
        setBypasses(byp);
        setCveBundle(cve);
        setProgramsBundle(prog);
      })
      .finally(() => setHubsLoading(false));
  }, [showToast]);

  useEffect(() => {
    const onPopState = () => setRoute(parseRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!route.topicSlug) {
      setActiveTopic(null);
      setTopicError(null);
      return;
    }
    let cancelled = false;
    setTopicLoading(true);
    setTopicError(null);
    loadTopicDetail(route.topicSlug)
      .then((detail) => {
        if (cancelled) return;
        setActiveTopic(detail);
        document.title = `${detail.topic} — HUNTERS // Write-Up Archive`;
      })
      .catch((err) => {
        if (cancelled) return;
        setActiveTopic(null);
        setTopicError(err instanceof Error ? err.message : 'Gagal memuat modul write-up');
      })
      .finally(() => {
        if (!cancelled) setTopicLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [route.topicSlug]);

  useEffect(() => {
    if (!route.labSlug) {
      setActiveLabDetail(null);
      return;
    }
    let cancelled = false;
    setLabDetailLoading(true);
    loadLabWriteupDetail(route.labSlug, route.labShard)
      .then((det) => {
        if (cancelled) return;
        setActiveLabDetail(det);
        document.title = det
          ? `${det.title} — HUNTERS // Lab PoC`
          : 'Lab Write-Up — HUNTERS // Archive';
      })
      .catch(() => {
        if (!cancelled) setActiveLabDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLabDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [route.labSlug, route.labShard]);

  useEffect(() => {
    if (!route.reportId) {
      setActiveReportDetail(null);
      return;
    }
    let cancelled = false;
    setReportLoading(true);
    loadDisclosedReportDetail(route.reportId)
      .then((det) => {
        if (cancelled) return;
        setActiveReportDetail(det);
        document.title = det
          ? `${det.title} (#${det.id}) — HUNTERS // Write-Up`
          : `Report #${route.reportId} — HUNTERS // Write-Up`;
      })
      .catch(() => {
        if (!cancelled) setActiveReportDetail(null);
      })
      .finally(() => {
        if (!cancelled) setReportLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [route.reportId]);

  const selectTab = useCallback((tab: PortalTab) => {
    const path = tab === 'payloads' ? '/' : `/${tab}`;
    if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState(null, '', path);
    }
    setLastHubTab(tab);
    setRoute({
      tab,
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
    });
    document.title = 'HUNTERS // Arsip Write-Up & Eksploit PoC';
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateToTopic = useCallback((slug: string, passageNumber?: number) => {
    const hash = passageNumber ? `#p-${passageNumber}` : '';
    const nextUrl = `/wu/${encodeURIComponent(slug)}${hash}`;
    if (window.location.pathname + window.location.hash !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setRoute({
      tab: 'payloads',
      topicSlug: slug,
      passageNumber: passageNumber ?? null,
      reportId: null,
      labSlug: null,
    });
    if (!passageNumber) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const navigateToLabArticle = useCallback((slug: string, shard?: number) => {
    const nextUrl = `/lab/${encodeURIComponent(slug)}`;
    if (window.location.pathname !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setLastHubTab('labs');
    setRoute({
      tab: 'labs',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: slug,
      labShard: shard,
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateToReport = useCallback(
    (reportId: number) => {
      const nextUrl = `/report/${reportId}`;
      if (window.location.pathname !== nextUrl) {
        window.history.pushState(null, '', nextUrl);
      }
      if (!route.topicSlug && !route.reportId && !route.labSlug) {
        setLastHubTab(route.tab);
      }
      setRoute({
        tab: 'reports',
        topicSlug: null,
        passageNumber: null,
        reportId,
        labSlug: null,
      });
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [route.tab, route.topicSlug, route.reportId, route.labSlug]
  );

  const handleBackFromReader = useCallback(() => {
    if (route.labSlug) {
      selectTab('labs');
    } else if (route.reportId) {
      selectTab(lastHubTab === 'payloads' ? 'reports' : lastHubTab);
    } else {
      selectTab('payloads');
    }
  }, [route.labSlug, route.reportId, lastHubTab, selectTab]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const openRandomWriteup = useCallback(() => {
    const labArts = (labBundle?.articles ?? []).filter((a) => a.hasPoc);
    if (route.tab === 'labs' && labArts.length > 0) {
      const picked = labArts[Math.floor(Math.random() * labArts.length)];
      navigateToLabArticle(picked.slug, picked.shard);
      return;
    }
    const localReports = (reportsBundle?.reports ?? []).filter((r) => r.hasLocalWriteup);
    if ((route.tab === 'reports' || route.tab === 'bypasses') && localReports.length > 0) {
      const picked = localReports[Math.floor(Math.random() * localReports.length)];
      navigateToReport(picked.id);
      return;
    }
    const list = catalog?.topics ?? [];
    if (list.length > 0) {
      const picked = list[Math.floor(Math.random() * list.length)];
      navigateToTopic(picked.slug);
    }
  }, [
    labBundle,
    catalog,
    reportsBundle,
    route.tab,
    navigateToLabArticle,
    navigateToTopic,
    navigateToReport,
  ]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.id)),
    [bookmarks]
  );

  const bookmarkedTopicSlugs = useMemo(() => {
    const s = new Set<string>();
    for (const b of bookmarks) {
      if (b.id.startsWith('topic:')) s.add(b.topicSlug);
    }
    return s;
  }, [bookmarks]);

  const localWriteupIds = useMemo(() => {
    const s = new Set<number>();
    for (const r of reportsBundle?.reports ?? []) {
      if (r.hasLocalWriteup) s.add(r.id);
    }
    return s;
  }, [reportsBundle]);

  const toggleTopicBookmark = useCallback(
    (topic: ArchiveTopicSummary) => {
      const id = `topic:${topic.slug}`;
      setBookmarks((prev) => {
        if (prev.some((b) => b.id === id)) {
          showToast(`Modul "${topic.topic}" dihapus dari tersimpan`);
          return prev.filter((b) => b.id !== id);
        }
        showToast(`Modul "${topic.topic}" disimpan`);
        return [
          {
            id,
            kind: 'topic',
            topicSlug: topic.slug,
            topic: topic.topic,
            title: `Modul Lengkap: ${topic.topic} (${topic.passageCount} WU)`,
            savedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    [showToast]
  );

  const togglePassageBookmark = useCallback(
    (passage: ArchivePassage) => {
      const id = `passage:${passage.id}`;
      setBookmarks((prev) => {
        if (prev.some((b) => b.id === id)) {
          showToast(`Bab #${passage.passageNumber} dihapus dari tersimpan`);
          return prev.filter((b) => b.id !== id);
        }
        showToast(`Bab #${passage.passageNumber} disimpan`);
        return [
          {
            id,
            kind: 'passage',
            topicSlug: passage.topicSlug,
            topic: passage.topic,
            passageNumber: passage.passageNumber,
            title: passage.title,
            savedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    [showToast]
  );

  const toggleLabBookmark = useCallback(() => {
    if (!activeLabDetail) return;
    const id = `lab:${activeLabDetail.slug}`;
    setBookmarks((prev) => {
      if (prev.some((b) => b.id === id)) {
        showToast('Artikel riset dihapus dari tersimpan');
        return prev.filter((b) => b.id !== id);
      }
      showToast('Artikel riset & PoC disimpan');
      return [
        {
          id,
          kind: 'lab',
          topicSlug: '',
          topic: activeLabDetail.sourceBadge,
          labSlug: activeLabDetail.slug,
          labShard: activeLabDetail.shard,
          title: activeLabDetail.title,
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  }, [activeLabDetail, showToast]);

  const activeReportSummary = useMemo(() => {
    if (!route.reportId) return null;
    return (reportsBundle?.reports ?? []).find((r) => r.id === route.reportId) ?? null;
  }, [reportsBundle, route.reportId]);

  const toggleReportBookmark = useCallback(() => {
    if (!route.reportId) return;
    const rid = route.reportId;
    const id = `report:${rid}`;
    const title =
      activeReportDetail?.title ||
      activeReportSummary?.title ||
      `Disclosed Report #${rid}`;
    const program =
      activeReportDetail?.program || activeReportSummary?.program || 'Bug Bounty';

    setBookmarks((prev) => {
      if (prev.some((b) => b.id === id)) {
        showToast(`Laporan #${rid} dihapus dari tersimpan`);
        return prev.filter((b) => b.id !== id);
      }
      showToast(`Laporan #${rid} disimpan`);
      return [
        {
          id,
          kind: 'report',
          topicSlug: '',
          topic: program,
          reportId: rid,
          title,
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  }, [route.reportId, activeReportDetail, activeReportSummary, showToast]);

  const handleOpenBookmark = useCallback(
    (bm: SavedBookmark) => {
      if (bm.labSlug) {
        navigateToLabArticle(bm.labSlug, bm.labShard);
      } else if (bm.reportId) {
        navigateToReport(bm.reportId);
      } else if (bm.topicSlug) {
        navigateToTopic(bm.topicSlug, bm.passageNumber);
      }
    },
    [navigateToLabArticle, navigateToReport, navigateToTopic]
  );

  const topics = catalog?.topics ?? [];
  const labArticles = labBundle?.articles ?? [];
  const isReaderMode = Boolean(route.topicSlug || route.reportId || route.labSlug);
  const activeReaderTitle = route.topicSlug
    ? activeTopic?.topic
    : route.labSlug
      ? activeLabDetail?.title
      : route.reportId
        ? activeReportDetail?.title || `Report #${route.reportId}`
        : undefined;

  const relatedLabArticles = useMemo(() => {
    if (!activeLabDetail) return [];
    return labArticles
      .filter(
        (a) =>
          a.slug !== activeLabDetail.slug &&
          (a.sourceBadge === activeLabDetail.sourceBadge || a.hasPoc)
      )
      .slice(0, 4);
  }, [activeLabDetail, labArticles]);

  return (
    <div className="relative min-h-[100dvh] bg-[#040406] text-[#F5F5F2]">
      {/* Fixed Film Grain & Ethereal Ambient Mesh Layers (GPU-safe) */}
      <div
        aria-hidden="true"
        className="noise-overlay pointer-events-none fixed inset-0 z-30 opacity-[0.026]"
      />
      <div
        aria-hidden="true"
        className="architectural-grid pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-44 left-1/4 w-[680px] h-[440px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(225,29,72,0.13),transparent_70%)] blur-3xl z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-16 right-1/6 w-[560px] h-[380px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.07),rgba(16,185,129,0.04)_50%,transparent_75%)] blur-3xl z-0"
      />

      <ArchiveNav
        activeTab={route.tab}
        isReaderMode={isReaderMode}
        activeReaderTitle={activeReaderTitle}
        bookmarkCount={bookmarks.length}
        onSelectTab={selectTab}
        onBackFromReader={handleBackFromReader}
        onOpenSearch={() => setCommandSearchOpen(true)}
        onOpenBookmarks={() => setBookmarksOpen(true)}
        onOpenRandomTopic={openRandomWriteup}
      />

      <main className="relative z-10">
        {route.topicSlug ? (
          <WriteupReaderView
            topic={activeTopic}
            loading={topicLoading}
            error={topicError}
            allTopics={topics}
            targetPassageNumber={route.passageNumber}
            bookmarkedIds={bookmarkedIds}
            onBackToCatalog={handleBackFromReader}
            onSelectTopic={navigateToTopic}
            onToggleTopicBookmark={toggleTopicBookmark}
            onTogglePassageBookmark={togglePassageBookmark}
            onNotify={showToast}
          />
        ) : route.labSlug ? (
          <LabWriteupReaderView
            article={activeLabDetail}
            loading={labDetailLoading}
            isBookmarked={bookmarkedIds.has(`lab:${route.labSlug}`)}
            relatedArticles={relatedLabArticles}
            onBack={handleBackFromReader}
            onToggleBookmark={toggleLabBookmark}
            onOpenArticle={navigateToLabArticle}
            onNotify={showToast}
          />
        ) : route.reportId ? (
          <DisclosedReportReaderView
            reportId={route.reportId}
            detail={activeReportDetail}
            summaryFallback={activeReportSummary}
            loading={reportLoading}
            isBookmarked={bookmarkedIds.has(`report:${route.reportId}`)}
            onBack={handleBackFromReader}
            onToggleBookmark={toggleReportBookmark}
            onNotify={showToast}
          />
        ) : route.tab === 'labs' ? (
          <LabWriteupsHub
            labBundle={labBundle}
            communityBundle={communityBundle}
            loading={hubsLoading}
            onOpenLabArticle={navigateToLabArticle}
          />
        ) : route.tab === 'reports' ? (
          <DisclosedReportsHub
            classes={classes}
            reportsBundle={reportsBundle}
            loading={hubsLoading}
            onOpenReport={navigateToReport}
          />
        ) : route.tab === 'bypasses' ? (
          <BypassLibraryHub
            bypasses={bypasses}
            localWriteupIds={localWriteupIds}
            loading={hubsLoading}
            onOpenReport={navigateToReport}
          />
        ) : route.tab === 'cves' ? (
          <CveLibraryHub
            bundle={cveBundle}
            loading={hubsLoading}
            onNotify={showToast}
          />
        ) : route.tab === 'programs' ? (
          <ProgramsDirectoryHub
            bundle={programsBundle}
            loading={hubsLoading}
            onOpenReport={navigateToReport}
          />
        ) : (
          <>
            <ArchiveHero
              catalog={catalog}
              labArticleCount={labBundle?.totalArticles ?? 214}
              labPocCount={labBundle?.totalPocBlocks ?? 1196}
              communityCount={communityBundle?.totalCount ?? 6421}
              disclosedFullCount={reportsBundle?.fullLocalWriteupCount ?? 431}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              onSelectCategory={setSelectedCategory}
              onSearchChange={setSearchQuery}
              onOpenCommandSearch={() => setCommandSearchOpen(true)}
              onExploreTopics={() => scrollToSection('topics')}
              onOpenRandomTopic={openRandomWriteup}
              onSelectTab={selectTab}
            />

            <TopicDirectorySection
              topics={topics}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              bookmarkedTopicSlugs={bookmarkedTopicSlugs}
              onSelectCategory={setSelectedCategory}
              onOpenTopic={navigateToTopic}
              onToggleTopicBookmark={toggleTopicBookmark}
            />

            <PassageExplorerSection
              entries={searchEntries}
              loading={searchLoading}
              selectedCategory={selectedCategory}
              globalQuery={searchQuery}
              onOpenPassage={navigateToTopic}
            />
          </>
        )}
      </main>

      <ArchiveFooter
        catalog={catalog}
        onOpenSearch={() => setCommandSearchOpen(true)}
      />

      <CommandSearchModal
        open={commandSearchOpen}
        topics={topics}
        entries={searchEntries}
        labArticles={labArticles}
        reports={reportsBundle?.reports ?? []}
        cves={cveBundle?.cves ?? []}
        onClose={() => setCommandSearchOpen(false)}
        onSelectTopic={navigateToTopic}
        onSelectLabArticle={navigateToLabArticle}
        onSelectReport={navigateToReport}
        onSelectCveTab={() => selectTab('cves')}
      />

      <BookmarksDrawer
        open={bookmarksOpen}
        bookmarks={bookmarks}
        onClose={() => setBookmarksOpen(false)}
        onOpenBookmark={handleOpenBookmark}
        onRemoveBookmark={(id) => setBookmarks((prev) => prev.filter((b) => b.id !== id))}
        onClearAll={() => {
          setBookmarks([]);
          showToast('Seluruh daftar tersimpan dibersihkan');
        }}
      />

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-6 right-6 z-50 rounded-full bg-[#111116]/95 backdrop-blur-xl ring-1 ring-white/[0.14] px-5 py-2.5 font-mono-code text-xs text-zinc-100 shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

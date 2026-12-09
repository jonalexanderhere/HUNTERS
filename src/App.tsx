import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArchiveFooter } from './components/archive/ArchiveFooter';
import { ArchiveHero } from './components/archive/ArchiveHero';
import { ArchiveNav } from './components/archive/ArchiveNav';
import { BookmarksDrawer } from './components/archive/BookmarksDrawer';
import { BreachNewsHub } from './components/archive/BreachNewsHub';
import { BypassLibraryHub } from './components/archive/BypassLibraryHub';
import { CommandSearchModal } from './components/archive/CommandSearchModal';
import { CreatorProfileView } from './components/archive/CreatorProfileView';
import { CtfArticleReaderView } from './components/archive/CtfArticleReaderView';
import { DisclosedReportReaderView } from './components/archive/DisclosedReportReaderView';
import { IntelHub, type IntelSubTab } from './components/archive/IntelHub';
import { LabWriteupReaderView } from './components/archive/LabWriteupReaderView';
import { LandingPageView } from './components/archive/LandingPageView';
import { PassageExplorerSection } from './components/archive/PassageExplorerSection';
import { ToolsDirectoryHub } from './components/archive/ToolsDirectoryHub';
import { TopicDirectorySection } from './components/archive/TopicDirectorySection';
import { VaultArticleReaderView } from './components/archive/VaultArticleReaderView';
import { WriteupReaderView } from './components/archive/WriteupReaderView';
import { WriteupVaultHub } from './components/archive/WriteupVaultHub';
import {
  loadArchiveCatalog,
  loadBountyDirectory,
  loadBreachNews,
  loadBypasses,
  loadCsirtIndonesia,
  loadCtfArticleDetail,
  loadCveLibrary,
  loadDisclosedReportDetail,
  loadLabWriteupDetail,
  loadLabWriteupsIndex,
  loadPrograms,
  loadReportsIndex,
  loadSearchIndex,
  loadToolsDirectory,
  loadTopicDetail,
  loadVaultArticleDetail,
  loadVaultManifest,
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
  BountyDirectoryBundle,
  BreachNewsBundle,
  BypassCategoryEntry,
  CsirtIndonesiaBundle,
  CtfArticleDetail,
  CveLibraryBundle,
  DisclosedReportDetail,
  LabWriteupDetail,
  LabWriteupsIndexBundle,
  PortalTab,
  ProgramsBundle,
  ReportsIndexBundle,
  SavedBookmark,
  ToolsDirectoryBundle,
  VaultArticleDetail,
  VaultManifest,
  VaultRecord,
  VaultSourceId,
} from './types/archive';

interface RouteState {
  tab: PortalTab;
  vaultSource: VaultSourceId;
  intelSubTab: IntelSubTab;
  topicSlug: string | null;
  passageNumber: number | null;
  reportId: number | null;
  labSlug: string | null;
  labShard?: number;
  vaultArticleId: string | null;
  vaultArticleShard?: number;
  ctfId: string | null;
  ctfShard?: number;
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') {
    return {
      tab: 'vault',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }
  const pathname = window.location.pathname;

  const wuMatch = pathname.match(/^\/wu\/([^/]+)/);
  if (wuMatch) {
    const hashMatch = window.location.hash.match(/^#p-(\d+)$/);
    return {
      tab: 'payloads',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: decodeURIComponent(wuMatch[1]),
      passageNumber: hashMatch ? Number(hashMatch[1]) : null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  const readMatch = pathname.match(/^\/read\/([^/]+)/);
  if (readMatch) {
    return {
      tab: 'vault',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: decodeURIComponent(readMatch[1]),
      ctfId: null,
    };
  }

  const ctfMatch = pathname.match(/^\/ctf\/([^/]+)/);
  if (ctfMatch) {
    return {
      tab: 'vault',
      vaultSource: 'ctf',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: decodeURIComponent(ctfMatch[1]),
    };
  }

  if (pathname === '/ctf' || pathname === '/ctf/') {
    return {
      tab: 'vault',
      vaultSource: 'ctf',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  const labMatch = pathname.match(/^\/lab\/([^/]+)/);
  if (labMatch) {
    return {
      tab: 'vault',
      vaultSource: 'labs',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: decodeURIComponent(labMatch[1]),
      vaultArticleId: null,
      ctfId: null,
    };
  }

  const repMatch = pathname.match(/^\/report\/(\d+)/);
  if (repMatch) {
    return {
      tab: 'vault',
      vaultSource: 'hackerone',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: Number(repMatch[1]),
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/payloads')) {
    return {
      tab: 'payloads',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/bypasses')) {
    return {
      tab: 'bypasses',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/breach-news') || pathname.startsWith('/breach')) {
    return {
      tab: 'breach-news',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/csirt')) {
    return {
      tab: 'intel',
      vaultSource: 'lampungcysec',
      intelSubTab: 'csirt-id',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/bounty-sources')) {
    return {
      tab: 'intel',
      vaultSource: 'lampungcysec',
      intelSubTab: 'bounty-sources',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/programs')) {
    return {
      tab: 'intel',
      vaultSource: 'lampungcysec',
      intelSubTab: 'programs',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/cves') || pathname.startsWith('/intel')) {
    return {
      tab: 'intel',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/labs')) {
    return {
      tab: 'vault',
      vaultSource: 'labs',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/vault') || pathname.startsWith('/writeups')) {
    return {
      tab: 'vault',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/tools')) {
    return {
      tab: 'tools',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  if (pathname.startsWith('/creator') || pathname.startsWith('/about')) {
    return {
      tab: 'creator',
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    };
  }

  return {
    tab: 'home',
    vaultSource: 'lampungcysec',
    intelSubTab: 'cves',
    topicSlug: null,
    passageNumber: null,
    reportId: null,
    labSlug: null,
    vaultArticleId: null,
    ctfId: null,
  };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(parseRouteFromLocation);
  const [lastHubTab, setLastHubTab] = useState<PortalTab>('vault');

  const [vaultManifest, setVaultManifest] = useState<VaultManifest | null>(null);
  const [loadedVaultMap, setLoadedVaultMap] = useState<Record<string, VaultRecord[]>>({});

  const [catalog, setCatalog] = useState<ArchiveCatalog | null>(null);
  const [searchEntries, setSearchEntries] = useState<ArchiveSearchEntry[]>([]);
  const [searchLoading, setSearchLoading] = useState(true);

  const [labBundle, setLabBundle] = useState<LabWriteupsIndexBundle | null>(null);
  const [reportsBundle, setReportsBundle] = useState<ReportsIndexBundle | null>(null);
  const [bypasses, setBypasses] = useState<BypassCategoryEntry[]>([]);
  const [cveBundle, setCveBundle] = useState<CveLibraryBundle | null>(null);
  const [bountyDirectory, setBountyDirectory] = useState<BountyDirectoryBundle | null>(null);
  const [csirtBundle, setCsirtBundle] = useState<CsirtIndonesiaBundle | null>(null);
  const [breachNews, setBreachNews] = useState<BreachNewsBundle | null>(null);
  const [toolsBundle, setToolsBundle] = useState<ToolsDirectoryBundle | null>(null);
  const [programsBundle, setProgramsBundle] = useState<ProgramsBundle | null>(null);
  const [hubsLoading, setHubsLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<ArchiveCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeTopic, setActiveTopic] = useState<ArchiveTopicDetail | null>(null);
  const [topicLoading, setTopicLoading] = useState(false);
  const [topicError, setTopicError] = useState<string | null>(null);

  const [activeLabDetail, setActiveLabDetail] = useState<LabWriteupDetail | null>(null);
  const [labDetailLoading, setLabDetailLoading] = useState(false);

  const [activeVaultArticle, setActiveVaultArticle] = useState<VaultArticleDetail | null>(null);
  const [vaultArticleLoading, setVaultArticleLoading] = useState(false);

  const [activeCtfArticle, setActiveCtfArticle] = useState<CtfArticleDetail | null>(null);
  const [ctfArticleLoading, setCtfArticleLoading] = useState(false);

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
    loadVaultManifest()
      .then((m) => setVaultManifest(m))
      .catch(() => {});

    loadArchiveCatalog()
      .then((data) => setCatalog(data))
      .catch(() => showToast('Gagal memuat katalog payload'));

    loadSearchIndex()
      .then((entries) => setSearchEntries(entries))
      .catch(() => {})
      .finally(() => setSearchLoading(false));

    Promise.all([
      loadLabWriteupsIndex().catch(() => null),
      loadReportsIndex().catch(() => null),
      loadBypasses().catch(() => []),
      loadCveLibrary().catch(() => null),
      loadBountyDirectory().catch(() => null),
      loadCsirtIndonesia().catch(() => null),
      loadBreachNews().catch(() => null),
      loadToolsDirectory().catch(() => null),
      loadPrograms().catch(() => null),
    ])
      .then(([labs, reps, byp, cve, bdir, csirt, bnews, tls, prog]) => {
        setLabBundle(labs);
        setReportsBundle(reps);
        setBypasses(byp);
        setCveBundle(cve);
        setBountyDirectory(bdir);
        setCsirtBundle(csirt);
        setBreachNews(bnews);
        setToolsBundle(tls);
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
    if (!route.vaultArticleId) {
      setActiveVaultArticle(null);
      return;
    }
    let cancelled = false;
    setVaultArticleLoading(true);
    loadVaultArticleDetail(route.vaultArticleId, route.vaultArticleShard)
      .then((det) => {
        if (cancelled) return;
        setActiveVaultArticle(det);
        document.title = det
          ? `${det.title} — HUNTERS // Write-Up`
          : 'Write-Up — HUNTERS // Archive';
      })
      .catch(() => {
        if (!cancelled) setActiveVaultArticle(null);
      })
      .finally(() => {
        if (!cancelled) setVaultArticleLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [route.vaultArticleId, route.vaultArticleShard]);

  useEffect(() => {
    if (!route.ctfId) {
      setActiveCtfArticle(null);
      return;
    }
    let cancelled = false;
    setCtfArticleLoading(true);
    loadCtfArticleDetail(route.ctfId, route.ctfShard)
      .then((det) => {
        if (cancelled) return;
        setActiveCtfArticle(det);
        document.title = det
          ? `${det.title} — HUNTERS // CTF Write-Up`
          : 'CTF Write-Up — HUNTERS // Archive';
      })
      .catch(() => {
        if (!cancelled) setActiveCtfArticle(null);
      })
      .finally(() => {
        if (!cancelled) setCtfArticleLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [route.ctfId, route.ctfShard]);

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
    const path = tab === 'home' ? '/' : `/${tab}`;
    if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState(null, '', path);
    }
    setLastHubTab(tab);
    setRoute({
      tab,
      vaultSource: 'lampungcysec',
      intelSubTab: 'cves',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    });
    document.title =
      tab === 'creator'
        ? 'Naura Ghifari Azhar — Creator // HUNTERS Archive'
        : tab === 'tools'
          ? 'Security & Bug Bounty Tools — HUNTERS // Archive'
          : 'HUNTERS // Pustaka Write-Up & PoC Terpadu';
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openVaultSource = useCallback(
    (src: 'lampungcysec' | 'ctf' | 'labs' | 'hackerone' | 'all') => {
      const path = src === 'ctf' ? '/ctf' : src === 'labs' ? '/labs' : '/vault';
      if (window.location.pathname !== path) {
        window.history.pushState(null, '', path);
      }
      setLastHubTab('vault');
      setRoute({
        tab: 'vault',
        vaultSource: src,
        intelSubTab: 'cves',
        topicSlug: null,
        passageNumber: null,
        reportId: null,
        labSlug: null,
        vaultArticleId: null,
        ctfId: null,
      });
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    []
  );

  const openBountySources = useCallback(() => {
    if (window.location.pathname !== '/bounty-sources') {
      window.history.pushState(null, '', '/bounty-sources');
    }
    setLastHubTab('intel');
    setRoute({
      tab: 'intel',
      vaultSource: 'lampungcysec',
      intelSubTab: 'bounty-sources',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openCsirtId = useCallback(() => {
    if (window.location.pathname !== '/csirt-indonesia') {
      window.history.pushState(null, '', '/csirt-indonesia');
    }
    setLastHubTab('intel');
    setRoute({
      tab: 'intel',
      vaultSource: 'lampungcysec',
      intelSubTab: 'csirt-id',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateToTopic = useCallback((slug: string, passageNumber?: number) => {
    const hash = passageNumber ? `#p-${passageNumber}` : '';
    const nextUrl = `/wu/${encodeURIComponent(slug)}${hash}`;
    if (window.location.pathname + window.location.hash !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setLastHubTab('payloads');
    setRoute((prev) => ({
      ...prev,
      tab: 'payloads',
      topicSlug: slug,
      passageNumber: passageNumber ?? null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: null,
    }));
    if (!passageNumber) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const navigateToLabArticle = useCallback((slug: string, shard?: number) => {
    const nextUrl = `/lab/${encodeURIComponent(slug)}`;
    if (window.location.pathname !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setLastHubTab('vault');
    setRoute((prev) => ({
      ...prev,
      tab: 'vault',
      vaultSource: 'labs',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: slug,
      labShard: shard,
      vaultArticleId: null,
      ctfId: null,
    }));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateToVaultArticle = useCallback((id: string, shard?: number) => {
    const nextUrl = `/read/${encodeURIComponent(id)}`;
    if (window.location.pathname !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setLastHubTab('vault');
    setRoute((prev) => ({
      ...prev,
      tab: 'vault',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: id,
      vaultArticleShard: shard,
      ctfId: null,
    }));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateToCtfArticle = useCallback((id: string, shard?: number) => {
    const nextUrl = `/ctf/${encodeURIComponent(id)}`;
    if (window.location.pathname !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setLastHubTab('vault');
    setRoute((prev) => ({
      ...prev,
      tab: 'vault',
      vaultSource: 'ctf',
      topicSlug: null,
      passageNumber: null,
      reportId: null,
      labSlug: null,
      vaultArticleId: null,
      ctfId: id,
      ctfShard: shard,
    }));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateToReport = useCallback(
    (reportId: number) => {
      const nextUrl = `/report/${reportId}`;
      if (window.location.pathname !== nextUrl) {
        window.history.pushState(null, '', nextUrl);
      }
      if (!route.topicSlug && !route.reportId && !route.labSlug && !route.vaultArticleId && !route.ctfId) {
        setLastHubTab(route.tab);
      }
      setRoute((prev) => ({
        ...prev,
        topicSlug: null,
        passageNumber: null,
        reportId,
        labSlug: null,
        vaultArticleId: null,
        ctfId: null,
      }));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [route.tab, route.topicSlug, route.reportId, route.labSlug, route.vaultArticleId, route.ctfId]
  );

  const handleBackFromReader = useCallback(() => {
    if (route.ctfId) {
      window.history.pushState(null, '', '/ctf');
      setRoute((prev) => ({
        ...prev,
        tab: 'vault',
        vaultSource: 'ctf',
        ctfId: null,
      }));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else if (route.labSlug) {
      window.history.pushState(null, '', '/labs');
      setRoute((prev) => ({
        ...prev,
        tab: 'vault',
        vaultSource: 'labs',
        labSlug: null,
      }));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else if (route.vaultArticleId) {
      selectTab('vault');
    } else if (route.reportId) {
      selectTab(lastHubTab);
    } else {
      selectTab('payloads');
    }
  }, [route.ctfId, route.labSlug, route.vaultArticleId, route.reportId, lastHubTab, selectTab]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const openRandomWriteup = useCallback(() => {
    if (route.tab === 'payloads') {
      const list = catalog?.topics ?? [];
      if (list.length > 0) {
        const picked = list[Math.floor(Math.random() * list.length)];
        navigateToTopic(picked.slug);
        return;
      }
    }
    const lcFull = (loadedVaultMap.lampungcysec ?? []).filter((r) => r.hasFullArticle);
    if (route.tab === 'vault' && lcFull.length > 0) {
      const picked = lcFull[Math.floor(Math.random() * lcFull.length)];
      navigateToVaultArticle(picked.id, picked.articleShard);
      return;
    }
    const labArts = (labBundle?.articles ?? []).filter((a) => a.hasPoc);
    if (labArts.length > 0) {
      const picked = labArts[Math.floor(Math.random() * labArts.length)];
      navigateToLabArticle(picked.slug, picked.shard);
      return;
    }
    const localReports = (reportsBundle?.reports ?? []).filter((r) => r.hasLocalWriteup);
    if (localReports.length > 0) {
      const picked = localReports[Math.floor(Math.random() * localReports.length)];
      navigateToReport(picked.id);
    }
  }, [
    route.tab,
    catalog,
    loadedVaultMap,
    labBundle,
    reportsBundle,
    navigateToTopic,
    navigateToVaultArticle,
    navigateToLabArticle,
    navigateToReport,
  ]);

  const handleVaultSourceLoaded = useCallback(
    (source: Exclude<VaultSourceId, 'all' | 'labs'>, rows: VaultRecord[]) => {
      setLoadedVaultMap((prev) => (prev[source] ? prev : { ...prev, [source]: rows }));
    },
    []
  );

  const allLoadedVaultRecords = useMemo(() => {
    const flat = Object.values(loadedVaultMap).flat();
    const seen = new Set<string>();
    const out: VaultRecord[] = [];
    for (const r of flat) {
      const key = r.canonicalKey || (r.reportId ? `h1:${r.reportId}` : r.url ? r.url.toLowerCase() : r.id);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(r);
    }
    return out;
  }, [loadedVaultMap]);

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

  const toggleVaultArticleBookmark = useCallback(() => {
    if (!activeVaultArticle) return;
    const id = `vault:${activeVaultArticle.id}`;
    setBookmarks((prev) => {
      if (prev.some((b) => b.id === id)) {
        showToast('Write-up dihapus dari tersimpan');
        return prev.filter((b) => b.id !== id);
      }
      showToast('Write-up disimpan');
      return [
        {
          id,
          kind: 'vault-article',
          topicSlug: '',
          topic: activeVaultArticle.category,
          vaultArticleId: activeVaultArticle.id,
          vaultArticleShard: route.vaultArticleShard,
          title: activeVaultArticle.title,
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  }, [activeVaultArticle, route.vaultArticleShard, showToast]);

  const toggleCtfBookmark = useCallback(() => {
    if (!activeCtfArticle) return;
    const id = `ctf:${activeCtfArticle.id}`;
    setBookmarks((prev) => {
      if (prev.some((b) => b.id === id)) {
        showToast('Write-up CTF dihapus dari tersimpan');
        return prev.filter((b) => b.id !== id);
      }
      showToast('Write-up CTF disimpan');
      return [
        {
          id,
          kind: 'ctf',
          topicSlug: '',
          topic: activeCtfArticle.ctfEvent,
          ctfId: activeCtfArticle.id,
          ctfShard: route.ctfShard,
          title: activeCtfArticle.title,
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  }, [activeCtfArticle, route.ctfShard, showToast]);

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
      if (bm.ctfId) {
        navigateToCtfArticle(bm.ctfId, bm.ctfShard);
      } else if (bm.vaultArticleId) {
        navigateToVaultArticle(bm.vaultArticleId, bm.vaultArticleShard);
      } else if (bm.labSlug) {
        navigateToLabArticle(bm.labSlug, bm.labShard);
      } else if (bm.reportId) {
        navigateToReport(bm.reportId);
      } else if (bm.topicSlug) {
        navigateToTopic(bm.topicSlug, bm.passageNumber);
      }
    },
    [navigateToCtfArticle, navigateToVaultArticle, navigateToLabArticle, navigateToReport, navigateToTopic]
  );

  const topics = catalog?.topics ?? [];
  const labArticles = labBundle?.articles ?? [];
  const isReaderMode = Boolean(
    route.topicSlug || route.reportId || route.labSlug || route.vaultArticleId || route.ctfId
  );
  const activeReaderTitle = route.topicSlug
    ? activeTopic?.topic
    : route.ctfId
      ? activeCtfArticle?.title
      : route.vaultArticleId
        ? activeVaultArticle?.title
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
    <div className="min-h-[100dvh] bg-[#050505] text-[#F4F4F5] flex flex-col relative">
      {/* Fixed GPU-safe Ambient Obsidian Atmosphere & Physical Film Grain */}
      <div className="vanguard-atmosphere" aria-hidden="true" />
      <div className="vanguard-grain" aria-hidden="true" />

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

      <main className="flex-1 relative z-10">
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
        ) : route.ctfId ? (
          <CtfArticleReaderView
            ctfId={route.ctfId}
            article={activeCtfArticle}
            loading={ctfArticleLoading}
            isBookmarked={bookmarkedIds.has(`ctf:${route.ctfId}`)}
            onBack={handleBackFromReader}
            onToggleBookmark={toggleCtfBookmark}
            onNotify={showToast}
          />
        ) : route.vaultArticleId ? (
          <VaultArticleReaderView
            articleId={route.vaultArticleId}
            article={activeVaultArticle}
            loading={vaultArticleLoading}
            isBookmarked={bookmarkedIds.has(`vault:${route.vaultArticleId}`)}
            onBack={handleBackFromReader}
            onToggleBookmark={toggleVaultArticleBookmark}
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
        ) : route.tab === 'home' ? (
          <LandingPageView
            manifest={vaultManifest}
            catalog={catalog}
            labArticles={labArticles}
            cveBundle={cveBundle}
            bountyDirectory={bountyDirectory}
            csirtBundle={csirtBundle}
            breachNews={breachNews}
            toolsBundle={toolsBundle}
            onNavigateTab={selectTab}
            onOpenVaultSource={openVaultSource}
            onOpenBountySources={openBountySources}
            onOpenCsirtId={openCsirtId}
            onOpenLabArticle={navigateToLabArticle}
            onOpenSearch={() => setCommandSearchOpen(true)}
          />
        ) : route.tab === 'breach-news' ? (
          <BreachNewsHub
            bundle={breachNews}
            loading={hubsLoading}
            onNotify={showToast}
          />
        ) : route.tab === 'tools' ? (
          <ToolsDirectoryHub
            bundle={toolsBundle}
            loading={hubsLoading}
            onNotify={showToast}
          />
        ) : route.tab === 'creator' ? (
          <CreatorProfileView
            manifest={vaultManifest}
            cveBundle={cveBundle}
            bountyDirectory={bountyDirectory}
            toolsBundle={toolsBundle}
            onNavigateTab={selectTab}
            onOpenCtf={() => openVaultSource('ctf')}
            onOpenBountySources={openBountySources}
          />
        ) : route.tab === 'payloads' ? (
          <>
            <ArchiveHero
              catalog={catalog}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              onSelectCategory={setSelectedCategory}
              onSearchChange={setSearchQuery}
              onOpenCommandSearch={() => setCommandSearchOpen(true)}
              onExploreTopics={() => scrollToSection('topics')}
              onOpenRandomTopic={openRandomWriteup}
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
        ) : route.tab === 'bypasses' ? (
          <BypassLibraryHub
            bypasses={bypasses}
            localWriteupIds={localWriteupIds}
            loading={hubsLoading}
            onOpenReport={navigateToReport}
          />
        ) : route.tab === 'intel' ? (
          <IntelHub
            cveBundle={cveBundle}
            bountyDirectory={bountyDirectory}
            csirtBundle={csirtBundle}
            programsBundle={programsBundle}
            loading={hubsLoading}
            initialSubTab={route.intelSubTab}
            onOpenReport={navigateToReport}
            onNotify={showToast}
          />
        ) : (
          <WriteupVaultHub
            manifest={vaultManifest}
            labArticles={labArticles}
            initialSource={route.vaultSource}
            onSourceLoaded={handleVaultSourceLoaded}
            onOpenVaultArticle={navigateToVaultArticle}
            onOpenCtfArticle={navigateToCtfArticle}
            onOpenReport={navigateToReport}
            onOpenLabArticle={navigateToLabArticle}
          />
        )}
      </main>

      <ArchiveFooter
        catalog={catalog}
        manifest={vaultManifest}
        onOpenSearch={() => setCommandSearchOpen(true)}
        onOpenCreator={() => selectTab('creator')}
      />

      <CommandSearchModal
        open={commandSearchOpen}
        topics={topics}
        entries={searchEntries}
        labArticles={labArticles}
        vaultRecords={allLoadedVaultRecords}
        reports={reportsBundle?.reports ?? []}
        cves={cveBundle?.cves ?? []}
        onClose={() => setCommandSearchOpen(false)}
        onSelectTopic={navigateToTopic}
        onSelectLabArticle={navigateToLabArticle}
        onSelectVaultArticle={navigateToVaultArticle}
        onSelectCtfArticle={navigateToCtfArticle}
        onSelectReport={navigateToReport}
        onSelectCveTab={() => selectTab('intel')}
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
          className="no-print fixed bottom-6 right-6 z-50 rounded-full p-1 bg-white/[0.06] ring-1 ring-white/[0.14] backdrop-blur-2xl"
        >
          <div className="rounded-full bg-[#09090D]/95 px-4 py-2 font-mono-code text-xs text-zinc-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArchiveFooter } from './components/archive/ArchiveFooter';
import { ArchiveHero } from './components/archive/ArchiveHero';
import { ArchiveNav } from './components/archive/ArchiveNav';
import { BookmarksDrawer } from './components/archive/BookmarksDrawer';
import { CommandSearchModal } from './components/archive/CommandSearchModal';
import { PassageExplorerSection } from './components/archive/PassageExplorerSection';
import { TopicDirectorySection } from './components/archive/TopicDirectorySection';
import { WriteupReaderView } from './components/archive/WriteupReaderView';
import {
  loadArchiveCatalog,
  loadSearchIndex,
  loadTopicDetail,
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
  SavedBookmark,
} from './types/archive';

interface RouteState {
  topicSlug: string | null;
  passageNumber: number | null;
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') {
    return { topicSlug: null, passageNumber: null };
  }
  const match = window.location.pathname.match(/^\/wu\/([^/]+)/);
  const topicSlug = match ? decodeURIComponent(match[1]) : null;
  const hashMatch = window.location.hash.match(/^#p-(\d+)$/);
  const passageNumber = hashMatch ? Number(hashMatch[1]) : null;
  return { topicSlug, passageNumber };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(parseRouteFromLocation);
  const [catalog, setCatalog] = useState<ArchiveCatalog | null>(null);
  const [searchEntries, setSearchEntries] = useState<ArchiveSearchEntry[]>([]);
  const [searchLoading, setSearchLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<ArchiveCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeTopic, setActiveTopic] = useState<ArchiveTopicDetail | null>(null);
  const [topicLoading, setTopicLoading] = useState(false);
  const [topicError, setTopicError] = useState<string | null>(null);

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
      .catch(() => {
        // ignore search index error
      })
      .finally(() => setSearchLoading(false));
  }, [showToast]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
    };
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
      document.title = 'HUNTERS // Perpustakaan Kumpulan Write-Up';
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
        setTopicError(
          err instanceof Error ? err.message : 'Gagal memuat modul write-up'
        );
      })
      .finally(() => {
        if (!cancelled) setTopicLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [route.topicSlug]);

  const navigateHome = useCallback(() => {
    if (window.location.pathname !== '/' || window.location.hash) {
      window.history.pushState(null, '', '/');
    }
    setRoute({ topicSlug: null, passageNumber: null });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigateToTopic = useCallback((slug: string, passageNumber?: number) => {
    const hash = passageNumber ? `#p-${passageNumber}` : '';
    const nextUrl = `/wu/${encodeURIComponent(slug)}${hash}`;
    if (window.location.pathname + window.location.hash !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setRoute({ topicSlug: slug, passageNumber: passageNumber ?? null });
    if (!passageNumber) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const openRandomTopic = useCallback(() => {
    const list = catalog?.topics ?? [];
    if (list.length === 0) return;
    const picked = list[Math.floor(Math.random() * list.length)];
    navigateToTopic(picked.slug);
  }, [catalog, navigateToTopic]);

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

  const toggleTopicBookmark = useCallback(
    (topic: ArchiveTopicSummary) => {
      const id = `topic:${topic.slug}`;
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.id === id);
        if (exists) {
          showToast(`Modul "${topic.topic}" dihapus dari tersimpan`);
          return prev.filter((b) => b.id !== id);
        }
        showToast(`Modul "${topic.topic}" disimpan`);
        return [
          {
            id,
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
        const exists = prev.some((b) => b.id === id);
        if (exists) {
          showToast(`Bab #${passage.passageNumber} dihapus dari tersimpan`);
          return prev.filter((b) => b.id !== id);
        }
        showToast(`Bab #${passage.passageNumber} disimpan`);
        return [
          {
            id,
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

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const clearAllBookmarks = useCallback(() => {
    setBookmarks([]);
    showToast('Seluruh daftar tersimpan dibersihkan');
  }, [showToast]);

  const topics = catalog?.topics ?? [];
  const isReaderMode = Boolean(route.topicSlug);

  return (
    <div className="relative min-h-[100dvh] bg-[#050505] text-[#F4F4F0]">
      <div
        aria-hidden="true"
        className="noise-overlay pointer-events-none fixed inset-0 z-30 opacity-[0.024]"
      />

      <ArchiveNav
        isReaderMode={isReaderMode}
        activeTopicTitle={activeTopic?.topic}
        bookmarkCount={bookmarks.length}
        onGoHome={navigateHome}
        onScrollToSection={scrollToSection}
        onOpenSearch={() => setCommandSearchOpen(true)}
        onOpenBookmarks={() => setBookmarksOpen(true)}
        onOpenRandomTopic={openRandomTopic}
      />

      <main className="relative z-10">
        {isReaderMode ? (
          <WriteupReaderView
            topic={activeTopic}
            loading={topicLoading}
            error={topicError}
            allTopics={topics}
            targetPassageNumber={route.passageNumber}
            bookmarkedIds={bookmarkedIds}
            onBackToCatalog={navigateHome}
            onSelectTopic={navigateToTopic}
            onToggleTopicBookmark={toggleTopicBookmark}
            onTogglePassageBookmark={togglePassageBookmark}
            onNotify={showToast}
          />
        ) : (
          <>
            <ArchiveHero
              catalog={catalog}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              onSelectCategory={setSelectedCategory}
              onSearchChange={setSearchQuery}
              onOpenCommandSearch={() => setCommandSearchOpen(true)}
              onExploreTopics={() => scrollToSection('topics')}
              onOpenRandomTopic={openRandomTopic}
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
        onClose={() => setCommandSearchOpen(false)}
        onSelectResult={navigateToTopic}
      />

      <BookmarksDrawer
        open={bookmarksOpen}
        bookmarks={bookmarks}
        onClose={() => setBookmarksOpen(false)}
        onOpenBookmark={navigateToTopic}
        onRemoveBookmark={removeBookmark}
        onClearAll={clearAllBookmarks}
      />

      {toast && (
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

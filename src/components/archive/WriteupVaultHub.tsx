import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  ArrowUpRight,
  CaretDown,
  Clock,
  CurrencyDollar,
  FunnelSimple,
  ListBullets,
  MagnifyingGlass,
  SquaresFour,
  TerminalWindow,
  ThumbsUp,
} from '@phosphor-icons/react';
import { loadVaultSource } from '../../lib/archiveApi';
import type {
  LabWriteupSummary,
  VaultManifest,
  VaultRecord,
  VaultSourceId,
} from '../../types/archive';

type SortKey = 'full-first' | 'bounty' | 'date' | 'upvotes' | 'title';
type ViewLayout = 'table' | 'cards';

interface WriteupVaultHubProps {
  manifest: VaultManifest | null;
  labArticles: LabWriteupSummary[];
  initialSource?: VaultSourceId;
  onSourceLoaded?: (source: Exclude<VaultSourceId, 'all' | 'labs'>, rows: VaultRecord[]) => void;
  onOpenVaultArticle: (id: string, shard?: number) => void;
  onOpenCtfArticle: (id: string, shard?: number) => void;
  onOpenReport: (reportId: number) => void;
  onOpenLabArticle: (slug: string, shard?: number) => void;
}

const PAGE_SIZE = 50;

export function WriteupVaultHub({
  manifest,
  labArticles,
  initialSource = 'lampungcysec',
  onSourceLoaded,
  onOpenVaultArticle,
  onOpenCtfArticle,
  onOpenReport,
  onOpenLabArticle,
}: WriteupVaultHubProps) {
  const [activeSource, setActiveSource] = useState<VaultSourceId>(initialSource);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLabBadge, setSelectedLabBadge] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('full-first');
  const [onlyBounty, setOnlyBounty] = useState(false);
  const [onlyOffline, setOnlyOffline] = useState(false);
  const [onlyPoc, setOnlyPoc] = useState(false);
  const [layout, setLayout] = useState<ViewLayout>('cards');
  const [page, setPage] = useState(1);
  const [expandedDetailIds, setExpandedDetailIds] = useState<Set<string>>(new Set());

  const [sourceRecords, setSourceRecords] = useState<
    Partial<Record<Exclude<VaultSourceId, 'all' | 'labs'>, VaultRecord[]>>
  >({});
  const [loadingSource, setLoadingSource] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setActiveSource(initialSource);
    setSelectedCategory('All');
    setPage(1);
  }, [initialSource]);

  useEffect(() => {
    if (activeSource === 'labs') return;

    const needed: Exclude<VaultSourceId, 'all' | 'labs'>[] =
      activeSource === 'all'
        ? ['lampungcysec', 'ctf', 'hackerone', 'pentesterland', 'github']
        : [activeSource];

    const missing = needed.filter((s) => !sourceRecords[s]);
    if (missing.length === 0) return;

    let cancelled = false;
    setLoadingSource(true);
    setLoadError(null);

    Promise.all(
      missing.map(async (src) => {
        const rows = await loadVaultSource(src);
        return [src, rows] as const;
      })
    )
      .then((pairs) => {
        if (cancelled) return;
        setSourceRecords((prev) => {
          const next = { ...prev };
          for (const [src, rows] of pairs) {
            next[src] = rows;
          }
          return next;
        });
        for (const [src, rows] of pairs) {
          onSourceLoaded?.(src, rows);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Gagal memuat dataset write-up');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSource(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeSource, sourceRecords, onSourceLoaded]);

  const activeRecords = useMemo<VaultRecord[]>(() => {
    if (activeSource === 'labs') return [];
    if (activeSource === 'all') {
      const labRows: VaultRecord[] = labArticles.map((art) => ({
        id: `lab-${art.slug}`,
        source: 'labs',
        sourceLabel: art.sourceBadge,
        category: art.tags[0] || 'Research Lab',
        title: art.title,
        program: art.source,
        authors: art.author,
        bounty: '',
        bountyNum: 0,
        url: art.url,
        date: art.publishedAt,
        year: art.publishedAt ? Number(art.publishedAt.slice(0, 4)) || 0 : 0,
        upvotes: art.codeCount,
        tags: [...art.cves.slice(0, 2), ...art.tags.slice(0, 3)],
        canonicalKey: art.url ? `lab:${art.url.toLowerCase().replace(/\/+$/, '')}` : `lab:${art.slug}`,
        hasLocalWriteup: true,
        labSlug: art.slug,
        labShard: art.shard,
        codeCount: art.codeCount,
      }));
      const combined = [
        ...(sourceRecords.ctf ?? []),
        ...(sourceRecords.lampungcysec ?? []),
        ...labRows,
        ...(sourceRecords.hackerone ?? []),
        ...(sourceRecords.pentesterland ?? []),
        ...(sourceRecords.github ?? []),
      ];
      const seenKeys = new Set<string>();
      const uniqueList: VaultRecord[] = [];
      for (const r of combined) {
        const key = r.canonicalKey || (r.reportId ? `h1:${r.reportId}` : r.url ? r.url.toLowerCase() : r.id);
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        uniqueList.push(r);
      }
      return uniqueList;
    }
    return sourceRecords[activeSource] ?? [];
  }, [activeSource, sourceRecords, labArticles]);

  const categoryOptions = useMemo(() => {
    if (activeSource === 'lampungcysec' && manifest?.lampungCategories) {
      return manifest.lampungCategories.map((c) => ({ name: c.name, count: c.count }));
    }
    const counts = new Map<string, number>();
    for (const r of activeRecords) {
      counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 14);
  }, [activeSource, manifest, activeRecords]);

  const isInAppReadable = (r: VaultRecord) =>
    Boolean(r.hasFullCtf || r.hasFullArticle || (r.hasLocalWriteup && r.reportId) || r.labSlug);

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = activeRecords.filter((r) => {
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false;
      if (onlyBounty && r.bountyNum <= 0) return false;
      if (onlyOffline && !isInAppReadable(r)) return false;
      if (!q) return true;
      const detailsText = r.details ? Object.values(r.details).join(' ') : '';
      const hay = `${r.title} ${r.program} ${r.authors} ${r.category} ${r.tags.join(' ')} ${r.excerpt ?? ''} ${detailsText}`.toLowerCase();
      return hay.includes(q);
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'full-first') {
        const aFull = isInAppReadable(a) ? 0 : 1;
        const bFull = isInAppReadable(b) ? 0 : 1;
        if (aFull !== bFull) return aFull - bFull;
        return b.bountyNum - a.bountyNum || b.upvotes - a.upvotes || (b.date || '').localeCompare(a.date || '');
      }
      if (sortBy === 'bounty') {
        return b.bountyNum - a.bountyNum || b.upvotes - a.upvotes || (b.date || '').localeCompare(a.date || '');
      }
      if (sortBy === 'date') {
        return (b.date || String(b.year || '')).localeCompare(a.date || String(a.year || '')) || b.bountyNum - a.bountyNum;
      }
      if (sortBy === 'upvotes') {
        return b.upvotes - a.upvotes || b.bountyNum - a.bountyNum;
      }
      return a.title.localeCompare(b.title);
    });
    return sorted;
  }, [activeRecords, selectedCategory, onlyBounty, onlyOffline, query, sortBy]);

  const labSources = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of labArticles) {
      counts.set(a.sourceBadge, (counts.get(a.sourceBadge) ?? 0) + 1);
    }
    return ['All', ...Array.from(counts.keys())];
  }, [labArticles]);

  const filteredLabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return labArticles.filter((a) => {
      if (selectedLabBadge !== 'All' && a.sourceBadge !== selectedLabBadge) return false;
      if (onlyPoc && !a.hasPoc) return false;
      if (!q) return true;
      return `${a.title} ${a.source} ${a.author} ${a.excerpt} ${a.cves.join(' ')} ${a.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [labArticles, selectedLabBadge, onlyPoc, query]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRecords = filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const liveStats = useMemo(() => {
    if (activeSource === 'labs') {
      const pocBlocks = filteredLabs.reduce((acc, a) => acc + a.codeCount, 0);
      return {
        count: filteredLabs.length,
        bountyUsd: 0,
        offlineCount: filteredLabs.length,
        pocBlocks,
      };
    }

    const activeBounty = filteredRecords.reduce((acc, r) => acc + r.bountyNum, 0);
    const offlineRows = filteredRecords.filter((r) => isInAppReadable(r)).length;
    const isUnfilteredAll =
      activeSource === 'all' &&
      selectedCategory === 'All' &&
      !query.trim() &&
      !onlyBounty &&
      !onlyOffline &&
      manifest;

    return {
      count: isUnfilteredAll ? manifest.totalWriteups : filteredRecords.length,
      bountyUsd: isUnfilteredAll ? manifest.totalBountyUsd : activeBounty,
      offlineCount: isUnfilteredAll ? manifest.fullOfflineCount : offlineRows,
      pocBlocks: manifest?.labPocBlocks ?? 0,
    };
  }, [
    activeSource,
    filteredLabs,
    filteredRecords,
    manifest,
    onlyBounty,
    onlyOffline,
    query,
    selectedCategory,
  ]);

  const toggleDetailsRow = (id: string) => {
    setExpandedDetailIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectSource = (src: VaultSourceId) => {
    setActiveSource(src);
    setSelectedCategory('All');
    setSelectedLabBadge('All');
    setPage(1);
  };

  const openRecordInAppOrExt = (rec: VaultRecord) => {
    if (rec.hasFullCtf) {
      onOpenCtfArticle(rec.id, rec.ctfShard);
    } else if (rec.labSlug) {
      onOpenLabArticle(rec.labSlug, rec.labShard);
    } else if (rec.hasFullArticle) {
      onOpenVaultArticle(rec.fullArticleId ?? rec.id, rec.articleShard);
    } else if (rec.hasLocalWriteup && rec.reportId) {
      onOpenReport(rec.reportId);
    } else if (rec.url) {
      window.open(rec.url, '_blank', 'noopener,noreferrer');
    }
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, safePage + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [safePage, totalPages]);

  return (
    <section className="pb-20 space-y-6">
      {/* Modern Research Index Hero Header */}
      <div className="border-b border-white/[0.07] bg-dot-grid hero-horizon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono-code text-[11px]">
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
                0 DUPLIKAT · MULTI-SOURCE VAULT
              </span>
              <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-violet-300">
                {(manifest?.ctfFullCount ?? 2267).toLocaleString('id-ID')} CTF Write-Ups
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Arsip Write-Up &amp; PoC
            </h1>
            <p className="font-mono-code text-xs text-zinc-400">
              <span className="text-zinc-100 font-medium">
                {(manifest?.totalWriteups ?? 24585).toLocaleString('id-ID')}
              </span>{' '}
              write-ups unik ·{' '}
              <span className="text-emerald-400 font-medium">
                {(manifest?.fullOfflineCount ?? 9500).toLocaleString('id-ID')}
              </span>{' '}
              full in-app ·{' '}
              <span className="text-zinc-200 font-medium">
                ${Math.round(manifest?.totalBountyUsd ?? 16587104).toLocaleString('en-US')}
              </span>{' '}
              bounties
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs text-zinc-400">
            <div className="modern-panel rounded-lg px-3.5 py-2">
              <span className="text-[10px] uppercase text-zinc-500 block">Tab Aktif</span>
              <strong className="text-white text-sm">
                {liveStats.count.toLocaleString('id-ID')} WU
              </strong>
            </div>
            <div className="modern-panel rounded-lg px-3.5 py-2">
              <span className="text-[10px] uppercase text-zinc-500 block">Full In-App</span>
              <strong className="text-emerald-400 text-sm">
                {liveStats.offlineCount.toLocaleString('id-ID')}
              </strong>
            </div>
            {liveStats.bountyUsd > 0 && (
              <div className="modern-panel rounded-lg px-3.5 py-2">
                <span className="text-[10px] uppercase text-zinc-500 block">Total Bounty</span>
                <strong className="text-white text-sm">
                  ${Math.round(liveStats.bountyUsd).toLocaleString('en-US')}
                </strong>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
      {/* Modern Pill Source Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          {
            id: 'lampungcysec' as const,
            label: 'LampungCySec',
            count: manifest?.sources.find((s) => s.id === 'lampungcysec')?.count ?? 4031,
          },
          {
            id: 'ctf' as const,
            label: 'CTF Write-Ups',
            count: manifest?.sources.find((s) => s.id === 'ctf')?.count ?? manifest?.ctfFullCount ?? 2267,
          },
          {
            id: 'labs' as const,
            label: 'Full Lab PoC',
            count: manifest?.labArticleCount ?? labArticles.length,
          },
          {
            id: 'hackerone' as const,
            label: 'HackerOne',
            count: manifest?.sources.find((s) => s.id === 'hackerone')?.count ?? 15316,
          },
          {
            id: 'pentesterland' as const,
            label: 'PentesterLand',
            count: manifest?.sources.find((s) => s.id === 'pentesterland')?.count ?? 6465,
          },
          {
            id: 'github' as const,
            label: 'GitHub Curated',
            count: manifest?.sources.find((s) => s.id === 'github')?.count ?? 809,
          },
          {
            id: 'all' as const,
            label: 'Semua Sumber',
            count: manifest?.totalWriteups ?? 24585,
          },
        ].map((src) => {
          const active = activeSource === src.id;
          return (
            <button
              key={src.id}
              type="button"
              onClick={() => handleSelectSource(src.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium border whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'border-white/25 bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
              }`}
            >
              <span>{src.label}</span>
              <span
                className={`font-mono-code text-[11px] ${
                  active ? 'text-zinc-700' : 'text-zinc-500'
                }`}
              >
                {src.count.toLocaleString('id-ID')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Filter Strip */}
      {activeSource === 'labs' ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {labSources.map((badge) => {
            const active = selectedLabBadge === badge;
            return (
              <button
                key={badge}
                type="button"
                onClick={() => setSelectedLabBadge(badge)}
                className={`rounded-md px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'border-zinc-500 bg-zinc-800 text-zinc-100 font-medium'
                    : 'border-zinc-800 bg-[#111113] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {badge === 'All' ? 'Semua Lab' : badge}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setPage(1);
            }}
            className={`rounded-md px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'border-zinc-500 bg-zinc-800 text-zinc-100 font-medium'
                : 'border-zinc-800 bg-[#111113] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Semua Kategori
          </button>
          {categoryOptions.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setSelectedCategory(active ? 'All' : cat.name);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'border-zinc-500 bg-zinc-800 text-zinc-100 font-medium'
                    : 'border-zinc-800 bg-[#111113] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span>{cat.name}</span>
                <span className="font-mono-code text-[10px] text-zinc-500">
                  {cat.count.toLocaleString('id-ID')}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search, Filter & Data Container */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113]">
        <div className="p-3 sm:p-4 border-b border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={15}
              weight="light"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={
                activeSource === 'labs'
                  ? 'Cari judul riset, CVE, RCE, SSRF, atau nama lab...'
                  : 'Cari judul write-up, program, peneliti, bug class, atau payload...'
              }
              className="w-full rounded-md border border-zinc-800 bg-[#09090B] focus:border-zinc-600 pl-9 pr-3 py-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeSource === 'labs' ? (
              <button
                type="button"
                onClick={() => setOnlyPoc((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono-code text-xs border transition-colors cursor-pointer ${
                  onlyPoc
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <TerminalWindow size={13} weight="light" />
                <span>Dengan Kode PoC</span>
              </button>
            ) : (
              <>
                <div className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#09090B] px-2.5 py-1.5">
                  <FunnelSimple size={13} weight="light" className="text-zinc-500" />
                  <select
                    aria-label="Urutkan Write-Up"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as SortKey);
                      setPage(1);
                    }}
                    className="bg-transparent font-mono-code text-xs text-zinc-200 focus:outline-none cursor-pointer"
                  >
                    <option value="full-first" className="bg-[#09090B]">
                      Full In-App + Bounty
                    </option>
                    <option value="bounty" className="bg-[#09090B]">
                      Bounty Tertinggi
                    </option>
                    <option value="date" className="bg-[#09090B]">
                      Terbaru
                    </option>
                    <option value="upvotes" className="bg-[#09090B]">
                      Upvotes Tertinggi
                    </option>
                    <option value="title" className="bg-[#09090B]">
                      Judul A–Z
                    </option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOnlyOffline((v) => !v);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono-code text-xs border transition-colors cursor-pointer ${
                    onlyOffline
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <TerminalWindow size={13} weight="light" />
                  <span>Full In-App Saja</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOnlyBounty((v) => !v);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono-code text-xs border transition-colors cursor-pointer ${
                    onlyBounty
                      ? 'border-zinc-500 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <CurrencyDollar size={13} weight="light" />
                  <span>Berbounty</span>
                </button>

                <div className="inline-flex rounded-md border border-zinc-800 bg-[#09090B] p-0.5">
                  <button
                    type="button"
                    onClick={() => setLayout('table')}
                    title="Tampilan Tabel"
                    className={`w-7 h-7 rounded flex items-center justify-center transition-colors cursor-pointer ${
                      layout === 'table'
                        ? 'bg-zinc-800 text-zinc-100'
                        : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    <ListBullets size={14} weight="light" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayout('cards')}
                    title="Tampilan Kartu"
                    className={`w-7 h-7 rounded flex items-center justify-center transition-colors cursor-pointer ${
                      layout === 'cards'
                        ? 'bg-zinc-800 text-zinc-100'
                        : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    <SquaresFour size={14} weight="light" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Lab Full PoC Grid */}
        {activeSource === 'labs' ? (
          filteredLabs.length === 0 ? (
            <p className="py-14 text-center text-sm text-zinc-400">
              Tidak ditemukan artikel riset yang cocok.
            </p>
          ) : (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredLabs.map((art) => (
                <button
                  key={art.slug}
                  type="button"
                  onClick={() => onOpenLabArticle(art.slug, art.shard)}
                  className="text-left rounded-md border border-zinc-800 bg-[#0C0C0E] hover:border-zinc-700 hover:bg-[#141417] overflow-hidden flex flex-col justify-between transition-colors cursor-pointer"
                >
                  <div>
                    {art.coverImage && (
                      <div className="h-36 w-full bg-[#09090B] border-b border-zinc-800/80 overflow-hidden">
                        <img
                          src={art.coverImage}
                          alt={art.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const parent = e.currentTarget.parentElement;
                            if (parent) parent.style.display = 'none';
                          }}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 font-mono-code text-[11px]">
                        <span className="text-zinc-300">{art.sourceBadge}</span>
                        <div className="flex items-center gap-2 text-zinc-500">
                          {art.codeCount > 0 && (
                            <span className="text-emerald-400">{art.codeCount} PoC</span>
                          )}
                          {(art.imageCount ?? 0) > 0 && (
                            <span className="text-sky-400">{art.imageCount} foto</span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} weight="light" />
                            {art.readingMinutes}m
                          </span>
                        </div>
                      </div>

                      <h3 className="font-display text-base font-medium text-zinc-100 line-clamp-2">
                        {art.title}
                      </h3>

                      {art.excerpt && (
                        <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                          {art.excerpt}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-2.5 border-t border-zinc-800/80 flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
                    <span className="truncate">
                      {art.publishedAt || 'Research'} · {art.author}
                    </span>
                    <span className="text-zinc-200 shrink-0">Baca Full →</span>
                  </div>
                </button>
              ))}
            </div>
          )
        ) : loadingSource ? (
          <div className="py-16 text-center font-mono-code text-xs uppercase tracking-widest text-zinc-400">
            Memuat dataset write-up...
          </div>
        ) : loadError ? (
          <div className="py-16 text-center text-sm text-rose-400">{loadError}</div>
        ) : pageRecords.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="text-sm text-zinc-400">
              Tidak ditemukan write-up yang cocok dengan filter saat ini.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('All');
                setOnlyBounty(false);
                setOnlyOffline(false);
                setPage(1);
              }}
              className="rounded-md border border-zinc-700 bg-zinc-800 px-3.5 py-1.5 font-mono-code text-xs text-zinc-200 cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : layout === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 bg-[#0E0E10]">
                  <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Tanggal</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Program &amp; Kategori</th>
                  <th className="py-2.5 px-3">Judul, Penulis &amp; Detail Teknis</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Bounty</th>
                  <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">Baca</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-sm">
                {pageRecords.map((rec) => {
                  const hasDetails = Boolean(rec.details && Object.keys(rec.details).length > 0);
                  const isExpanded = expandedDetailIds.has(rec.id);
                  const inApp = isInAppReadable(rec);

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-zinc-900/50 transition-colors align-top"
                    >
                      <td className="py-3 pl-4 pr-3 font-mono-code text-xs text-zinc-500 whitespace-nowrap">
                        {rec.date || (rec.year ? String(rec.year) : '—')}
                      </td>

                      <td className="py-3 px-3 min-w-[165px]">
                        <span className="block text-xs font-medium text-zinc-200 truncate max-w-[195px]">
                          {rec.program || rec.sourceLabel}
                        </span>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
                            {rec.category}
                          </span>
                          {activeSource === 'all' && (
                            <span className="font-mono-code text-[10px] text-zinc-500">
                              {rec.sourceLabel}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 min-w-[280px] max-w-xl">
                        <div className="space-y-1.5">
                          <div className="flex items-start gap-2">
                            {inApp ? (
                              <span
                                title="Tersedia penjelasan penuh di dalam web"
                                className="mt-0.5 shrink-0 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono-code text-[10px] font-medium text-emerald-400"
                              >
                                FULL
                              </span>
                            ) : (
                              <span className="mt-0.5 shrink-0 rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-500">
                                EXT
                              </span>
                            )}

                            {inApp ? (
                              <button
                                type="button"
                                onClick={() => openRecordInAppOrExt(rec)}
                                className="text-left font-medium text-zinc-100 hover:text-rose-300 transition-colors cursor-pointer"
                              >
                                {rec.title}
                              </button>
                            ) : (
                              <a
                                href={rec.url}
                                target="_blank"
                                rel="noreferrer"
                                className="font-medium text-zinc-200 hover:text-zinc-50 transition-colors"
                              >
                                {rec.title}
                              </a>
                            )}
                          </div>

                          {rec.excerpt && (
                            <p className="text-xs text-zinc-400 line-clamp-1 pl-12">
                              {rec.excerpt}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2.5 pl-12 font-mono-code text-[11px] text-zinc-500">
                            {rec.authors && <span>{rec.authors}</span>}
                            {(rec.codeCount ?? 0) > 0 && (
                              <span className="text-emerald-400">
                                {rec.codeCount} PoC
                              </span>
                            )}
                            {rec.upvotes > 0 && (
                              <span className="inline-flex items-center gap-1 text-zinc-400">
                                <ThumbsUp size={11} weight="light" />
                                {rec.upvotes}
                              </span>
                            )}
                            {hasDetails && (
                              <button
                                type="button"
                                onClick={() => toggleDetailsRow(rec.id)}
                                className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-300 cursor-pointer"
                              >
                                <span>{isExpanded ? 'Tutup Detail' : 'Detail Teknis'}</span>
                                <CaretDown
                                  size={10}
                                  weight="light"
                                  className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                />
                              </button>
                            )}
                          </div>

                          {hasDetails && isExpanded && rec.details && (
                            <div className="ml-12 mt-2 rounded-md border border-zinc-800 bg-[#09090B] p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                              {Object.entries(rec.details).map(([k, v]) => (
                                <div key={k} className="space-y-0.5 min-w-0">
                                  <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                                    {k}
                                  </span>
                                  <span className="font-mono-code text-[11px] text-zinc-200 break-words block">
                                    {v}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono-code text-xs whitespace-nowrap">
                        {rec.bounty ? (
                          <span className="text-emerald-400 font-semibold">{rec.bounty}</span>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>

                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        {inApp ? (
                          <button
                            type="button"
                            onClick={() => openRecordInAppOrExt(rec)}
                            className="inline-flex items-center gap-1 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                          >
                            <span>Baca Full</span>
                            <ArrowUpRight size={12} weight="light" />
                          </button>
                        ) : (
                          <a
                            href={rec.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1 font-mono-code text-[11px] text-zinc-300 transition-colors"
                          >
                            <span>Sumber</span>
                            <ArrowSquareOut size={12} weight="light" />
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {pageRecords.map((rec) => {
              const inApp = isInAppReadable(rec);
              return (
                <div
                  key={rec.id}
                  className="rounded-md border border-zinc-800 bg-[#0C0C0E] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {rec.coverImage && (
                      <div className="h-32 w-full bg-[#09090B] border-b border-zinc-800/80 overflow-hidden">
                        <img
                          src={rec.coverImage}
                          alt={rec.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const parent = e.currentTarget.parentElement;
                            if (parent) parent.style.display = 'none';
                          }}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {inApp && (
                            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-400">
                              FULL
                            </span>
                          )}
                          {(rec.imageCount ?? 0) > 0 && (
                            <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-sky-300">
                              {rec.imageCount} foto
                            </span>
                          )}
                          <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-zinc-300">
                            {rec.category}
                          </span>
                          {rec.program && (
                            <span className="text-zinc-400 truncate max-w-[160px]">
                              {rec.program}
                            </span>
                          )}
                        </div>
                        {rec.bounty && (
                          <span className="font-semibold text-emerald-400">{rec.bounty}</span>
                        )}
                      </div>

                      <h3 className="font-medium text-sm text-zinc-100 leading-snug">
                        {rec.title}
                      </h3>

                      {rec.excerpt && (
                        <p className="text-xs text-zinc-400 line-clamp-2">{rec.excerpt}</p>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-2.5 border-t border-zinc-800/80 flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
                    <span className="truncate">
                      {rec.authors || rec.sourceLabel} {rec.date ? `· ${rec.date}` : ''}
                    </span>
                    {inApp ? (
                      <button
                        type="button"
                        onClick={() => openRecordInAppOrExt(rec)}
                        className="text-zinc-100 hover:underline cursor-pointer"
                      >
                        Baca Full →
                      </button>
                    ) : (
                      <a
                        href={rec.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-zinc-300 hover:text-zinc-100 inline-flex items-center gap-1"
                      >
                        <span>Sumber</span>
                        <ArrowSquareOut size={12} weight="light" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Crisp Pagination */}
        {activeSource !== 'labs' && filteredRecords.length > 0 && (
          <div className="px-4 py-3 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono-code text-xs text-zinc-400">
            <span>
              Menampilkan{' '}
              <strong className="text-zinc-100">
                {((safePage - 1) * PAGE_SIZE + 1).toLocaleString('id-ID')}–
                {Math.min(safePage * PAGE_SIZE, filteredRecords.length).toLocaleString('id-ID')}
              </strong>{' '}
              dari{' '}
              <strong className="text-zinc-100">
                {filteredRecords.length.toLocaleString('id-ID')}
              </strong>{' '}
              write-up
            </span>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 140, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                >
                  <ArrowLeft size={12} weight="light" />
                  <span>Prev</span>
                </button>

                {pageNumbers.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      setPage(num);
                      window.scrollTo({ top: 140, behavior: 'smooth' });
                    }}
                    className={`w-7 h-7 rounded-md text-xs transition-colors cursor-pointer ${
                      num === safePage
                        ? 'bg-zinc-100 text-zinc-950 font-semibold'
                        : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {num}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 140, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                >
                  <span>Next</span>
                  <ArrowRight size={12} weight="light" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </section>
  );
}

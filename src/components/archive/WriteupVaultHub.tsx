import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  ArrowUpRight,
  CaretDown,
  Clock,
  CurrencyDollar,
  Database,
  FileText,
  Flask,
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
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { Reveal } from '../ui/Reveal';

type SortKey = 'bounty' | 'date' | 'upvotes' | 'title';
type ViewLayout = 'table' | 'cards';

interface WriteupVaultHubProps {
  manifest: VaultManifest | null;
  labArticles: LabWriteupSummary[];
  initialSource?: VaultSourceId;
  onSourceLoaded?: (source: Exclude<VaultSourceId, 'all' | 'labs'>, rows: VaultRecord[]) => void;
  onOpenReport: (reportId: number) => void;
  onOpenLabArticle: (slug: string, shard?: number) => void;
}

const PAGE_SIZE = 50;

export function WriteupVaultHub({
  manifest,
  labArticles,
  initialSource = 'lampungcysec',
  onSourceLoaded,
  onOpenReport,
  onOpenLabArticle,
}: WriteupVaultHubProps) {
  const [activeSource, setActiveSource] = useState<VaultSourceId>(initialSource);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLabBadge, setSelectedLabBadge] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('bounty');
  const [onlyBounty, setOnlyBounty] = useState(false);
  const [onlyOffline, setOnlyOffline] = useState(false);
  const [onlyPoc, setOnlyPoc] = useState(false);
  const [layout, setLayout] = useState<ViewLayout>('table');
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
        ? ['lampungcysec', 'hackerone', 'pentesterland', 'github']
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
        hasLocalWriteup: true,
        labSlug: art.slug,
        labShard: art.shard,
        codeCount: art.codeCount,
      }));
      return [
        ...(sourceRecords.lampungcysec ?? []),
        ...labRows,
        ...(sourceRecords.hackerone ?? []),
        ...(sourceRecords.pentesterland ?? []),
        ...(sourceRecords.github ?? []),
      ];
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

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = activeRecords.filter((r) => {
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false;
      if (onlyBounty && r.bountyNum <= 0) return false;
      if (onlyOffline && !r.hasLocalWriteup) return false;
      if (!q) return true;
      const detailsText = r.details ? Object.values(r.details).join(' ') : '';
      const hay = `${r.title} ${r.program} ${r.authors} ${r.category} ${r.tags.join(' ')} ${detailsText}`.toLowerCase();
      return hay.includes(q);
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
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

  // Lab Articles filtering when activeSource === 'labs'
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

  // Live KPI stats reflecting current active source & category filter
  const liveStats = useMemo(() => {
    if (activeSource === 'labs') {
      const pocBlocks = filteredLabs.reduce((acc, a) => acc + a.codeCount, 0);
      return {
        count: filteredLabs.length,
        bountyUsd: 0,
        offlineCount: filteredLabs.length,
        sourceCountLabel: `${Math.max(1, labSources.length - 1)} Lab Riset`,
        pocBlocks,
      };
    }

    const activeBounty = filteredRecords.reduce((acc, r) => acc + r.bountyNum, 0);
    const offlineRows = filteredRecords.filter((r) => r.hasLocalWriteup).length;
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
      sourceCountLabel:
        activeSource === 'all'
          ? '5 Sumber Terintegrasi'
          : manifest?.sources.find((s) => s.id === activeSource)?.label ?? activeSource,
      pocBlocks: manifest?.labPocBlocks ?? 0,
    };
  }, [
    activeSource,
    filteredLabs,
    filteredRecords,
    labSources.length,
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

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, safePage + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [safePage, totalPages]);

  return (
    <section className="pt-28 pb-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Compact Executive Header */}
      <Reveal>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Eyebrow tone="crimson">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                WRITE-UP &amp; POC MASTER VAULT
              </Eyebrow>
              <Eyebrow tone="emerald">
                {manifest ? manifest.totalWriteups.toLocaleString('id-ID') : '27.486'} TOTAL ARSIP
              </Eyebrow>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.06] text-metallic">
              Pustaka Write-Up &amp; PoC Terpadu
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Kumpulan write-up bug bounty dan riset keamanan dari LampungCySec, Lab PoC
              internasional, HackerOne, PentesterLand, serta indeks kurasi GitHub dalam satu
              portal cepat dan rapi.
            </p>
          </div>
        </div>
      </Reveal>

      {/* 4 Clean Double-Bezel KPI Cards */}
      <Reveal delayMs={60}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <BezelCard innerClassName="p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="font-mono-code text-[10px] uppercase tracking-[0.2em]">
                Total Write-Up Aktif
              </span>
              <FileText size={16} weight="light" className="text-rose-400" />
            </div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
              {liveStats.count.toLocaleString('id-ID')}
            </p>
            <span className="font-mono-code text-[11px] text-zinc-500 truncate">
              {selectedCategory === 'All' ? 'Semua kategori aktif' : `Kategori: ${selectedCategory}`}
            </span>
          </BezelCard>

          <BezelCard innerClassName="p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="font-mono-code text-[10px] uppercase tracking-[0.2em]">
                Total Bounty Terdata
              </span>
              <CurrencyDollar size={16} weight="light" className="text-emerald-400" />
            </div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-emerald-300 tabular-nums">
              ${Math.round(liveStats.bountyUsd).toLocaleString('en-US')}
            </p>
            <span className="font-mono-code text-[11px] text-zinc-500">
              Akumulasi reward terverifikasi
            </span>
          </BezelCard>

          <BezelCard innerClassName="p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="font-mono-code text-[10px] uppercase tracking-[0.2em]">
                Full WU &amp; PoC Offline
              </span>
              <TerminalWindow size={16} weight="light" className="text-sky-400" />
            </div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
              {activeSource === 'labs'
                ? `${liveStats.offlineCount} (${liveStats.pocBlocks} PoC)`
                : liveStats.offlineCount.toLocaleString('id-ID')}
            </p>
            <span className="font-mono-code text-[11px] text-zinc-500">
              Dapat dibaca langsung di web
            </span>
          </BezelCard>

          <BezelCard innerClassName="p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="font-mono-code text-[10px] uppercase tracking-[0.2em]">
                Sumber Terintegrasi
              </span>
              <Database size={16} weight="light" className="text-amber-300" />
            </div>
            <p className="font-display text-xl sm:text-2xl font-semibold text-zinc-100 truncate">
              {liveStats.sourceCountLabel}
            </p>
            <span className="font-mono-code text-[11px] text-zinc-500">
              Total global {manifest ? manifest.totalWriteups.toLocaleString('id-ID') : '27.486'} WU
            </span>
          </BezelCard>
        </div>
      </Reveal>

      {/* Source Switcher Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            id: 'lampungcysec' as const,
            label: 'LampungCySec',
            count: manifest?.sources.find((s) => s.id === 'lampungcysec')?.count ?? 4723,
          },
          {
            id: 'all' as const,
            label: 'Semua Sumber',
            count: manifest?.totalWriteups ?? 27486,
          },
          {
            id: 'labs' as const,
            label: 'Lab Full PoC',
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
            count: manifest?.sources.find((s) => s.id === 'pentesterland')?.count ?? 6421,
          },
          {
            id: 'github' as const,
            label: 'GitHub Curated',
            count: manifest?.sources.find((s) => s.id === 'github')?.count ?? 812,
          },
        ].map((src) => {
          const active = activeSource === src.id;
          return (
            <button
              key={src.id}
              type="button"
              onClick={() => handleSelectSource(src.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                active
                  ? 'bg-[#F4F4F0] text-[#050505] font-semibold shadow-sm'
                  : 'bg-white/[0.04] text-zinc-300 ring-1 ring-white/[0.09] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <span>{src.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono-code text-[10px] ${
                  active ? 'bg-[#050505]/12 text-[#050505]' : 'bg-white/[0.06] text-zinc-400'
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
                className={`rounded-full px-3.5 py-1.5 text-xs transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40 font-medium'
                    : 'bg-white/[0.03] text-zinc-400 ring-1 ring-white/[0.07] hover:text-zinc-100'
                }`}
              >
                {badge === 'All' ? 'Semua Lab Riset' : badge}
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
            className={`rounded-full px-3.5 py-1.5 text-xs transition-all cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40 font-medium'
                : 'bg-white/[0.03] text-zinc-400 ring-1 ring-white/[0.07] hover:text-zinc-100'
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40 font-medium'
                    : 'bg-white/[0.03] text-zinc-400 ring-1 ring-white/[0.07] hover:text-zinc-100'
                }`}
              >
                <span>{cat.name}</span>
                <span className="font-mono-code text-[10px] text-zinc-400">
                  {cat.count.toLocaleString('id-ID')}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Toolbar + Data Container */}
      <BezelCard innerClassName="p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={16}
              weight="light"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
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
              className="w-full rounded-full bg-white/[0.035] ring-1 ring-white/[0.09] focus:ring-rose-500/45 pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeSource === 'labs' ? (
              <button
                type="button"
                onClick={() => setOnlyPoc((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-mono-code text-xs transition-colors cursor-pointer ${
                  onlyPoc
                    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                    : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-100'
                }`}
              >
                <TerminalWindow size={14} weight="light" />
                <span>Dengan Kode PoC</span>
              </button>
            ) : (
              <>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] px-3 py-1.5">
                  <FunnelSimple size={13} weight="light" className="text-zinc-400" />
                  <select
                    aria-label="Urutkan Write-Up"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as SortKey);
                      setPage(1);
                    }}
                    className="bg-transparent font-mono-code text-xs text-zinc-200 focus:outline-none cursor-pointer"
                  >
                    <option value="bounty" className="bg-[#09090D]">
                      Bounty Tertinggi
                    </option>
                    <option value="date" className="bg-[#09090D]">
                      Terbaru
                    </option>
                    <option value="upvotes" className="bg-[#09090D]">
                      Upvotes Tertinggi
                    </option>
                    <option value="title" className="bg-[#09090D]">
                      Judul A–Z
                    </option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOnlyBounty((v) => !v);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-code text-xs transition-colors cursor-pointer ${
                    onlyBounty
                      ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                      : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-100'
                  }`}
                >
                  <CurrencyDollar size={13} weight="light" />
                  <span>Berbounty</span>
                </button>

                {(activeSource === 'all' || activeSource === 'hackerone') && (
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyOffline((v) => !v);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-code text-xs transition-colors cursor-pointer ${
                      onlyOffline
                        ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                        : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-100'
                    }`}
                  >
                    <TerminalWindow size={13} weight="light" />
                    <span>Full Offline</span>
                  </button>
                )}

                <div className="inline-flex rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] p-0.5">
                  <button
                    type="button"
                    onClick={() => setLayout('table')}
                    title="Tampilan Tabel"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      layout === 'table'
                        ? 'bg-[#F4F4F0] text-[#050505]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <ListBullets size={15} weight="light" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayout('cards')}
                    title="Tampilan Kartu"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      layout === 'cards'
                        ? 'bg-[#F4F4F0] text-[#050505]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <SquaresFour size={15} weight="light" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Lab Full PoC Grid View */}
        {activeSource === 'labs' ? (
          filteredLabs.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-400">
              Tidak ditemukan artikel riset yang cocok.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredLabs.map((art) => (
                <button
                  key={art.slug}
                  type="button"
                  onClick={() => onOpenLabArticle(art.slug, art.shard)}
                  className="text-left rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] ring-1 ring-white/[0.08] hover:ring-white/[0.18] p-5 flex flex-col justify-between gap-4 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
                      <span className="rounded-full bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/25 px-2.5 py-0.5 uppercase">
                        {art.sourceBadge}
                      </span>
                      <div className="flex items-center gap-2">
                        {art.codeCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 text-emerald-300 px-2 py-0.5">
                            <TerminalWindow size={11} weight="light" />
                            {art.codeCount} PoC
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-zinc-500">
                          <Clock size={11} weight="light" />
                          {art.readingMinutes}m
                        </span>
                      </div>
                    </div>

                    <h3 className="font-display text-lg font-medium text-zinc-100 group-hover:text-rose-200 transition-colors line-clamp-2">
                      {art.title}
                    </h3>

                    {art.excerpt && (
                      <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                        {art.excerpt}
                      </p>
                    )}

                    {(art.cves.length > 0 || art.tags.length > 0) && (
                      <div className="flex flex-wrap gap-1.5">
                        {art.cves.slice(0, 2).map((c) => (
                          <span
                            key={c}
                            className="rounded bg-amber-500/12 text-amber-200 px-2 py-0.5 font-mono-code text-[10px]"
                          >
                            {c}
                          </span>
                        ))}
                        {art.tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="rounded bg-white/[0.04] text-zinc-300 px-2 py-0.5 font-mono-code text-[10px]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
                    <span className="truncate">
                      {art.publishedAt || 'Research'} · {art.author}
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-200 shrink-0">
                      <Flask size={12} weight="light" className="text-rose-400" />
                      Baca Full
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )
        ) : loadingSource ? (
          <div className="py-16 text-center font-mono-code text-xs uppercase tracking-[0.2em] text-rose-300 animate-pulse">
            MEMUAT DATASET WRITE-UP...
          </div>
        ) : loadError ? (
          <div className="py-16 text-center text-sm text-rose-300">{loadError}</div>
        ) : pageRecords.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="text-sm text-zinc-300">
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
              className="rounded-full bg-white/[0.08] hover:bg-white/[0.14] px-4 py-1.5 font-mono-code text-xs text-zinc-200 cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : layout === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                  <th className="py-3 pr-3 whitespace-nowrap">Tanggal</th>
                  <th className="py-3 px-3 whitespace-nowrap">Program &amp; Kategori</th>
                  <th className="py-3 px-3">Judul, Penulis &amp; Detail Teknis</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Bounty</th>
                  <th className="py-3 pl-3 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {pageRecords.map((rec) => {
                  const hasDetails = Boolean(rec.details && Object.keys(rec.details).length > 0);
                  const isExpanded = expandedDetailIds.has(rec.id);

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-white/[0.025] transition-colors align-top"
                    >
                      <td className="py-3.5 pr-3 font-mono-code text-xs text-zinc-500 whitespace-nowrap">
                        {rec.date || (rec.year ? String(rec.year) : '—')}
                      </td>

                      <td className="py-3.5 px-3 min-w-[165px]">
                        <div className="space-y-1">
                          <span className="block text-xs font-medium text-zinc-200 truncate max-w-[200px]">
                            {rec.program || rec.sourceLabel}
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="rounded-md bg-rose-500/12 text-rose-300 ring-1 ring-rose-500/25 px-1.5 py-0.5 font-mono-code text-[10px]">
                              {rec.category}
                            </span>
                            {activeSource === 'all' && (
                              <span className="rounded-md bg-white/[0.05] text-zinc-400 px-1.5 py-0.5 font-mono-code text-[10px]">
                                {rec.sourceLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 min-w-[280px] max-w-xl">
                        <div className="space-y-1.5">
                          {rec.labSlug ? (
                            <button
                              type="button"
                              onClick={() => onOpenLabArticle(rec.labSlug!, rec.labShard)}
                              className="text-left font-medium text-zinc-100 hover:text-rose-300 transition-colors cursor-pointer"
                            >
                              {rec.title}
                            </button>
                          ) : rec.hasLocalWriteup && rec.reportId ? (
                            <button
                              type="button"
                              onClick={() => onOpenReport(rec.reportId!)}
                              className="text-left font-medium text-zinc-100 hover:text-rose-300 transition-colors cursor-pointer"
                            >
                              {rec.title}
                            </button>
                          ) : (
                            <a
                              href={rec.url}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-zinc-100 hover:text-rose-300 transition-colors inline-block"
                            >
                              {rec.title}
                            </a>
                          )}

                          <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px] text-zinc-500">
                            {rec.authors && <span>{rec.authors}</span>}
                            {rec.upvotes > 0 && (
                              <span className="inline-flex items-center gap-1 text-sky-300">
                                <ThumbsUp size={11} weight="light" />
                                {rec.upvotes}
                              </span>
                            )}
                            {rec.hasLocalWriteup && (
                              <span className="rounded bg-emerald-500/12 text-emerald-300 px-1.5 py-0.2 text-[10px]">
                                Full Offline
                              </span>
                            )}
                            {hasDetails && (
                              <button
                                type="button"
                                onClick={() => toggleDetailsRow(rec.id)}
                                className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-0.5 text-[10px] text-zinc-200 cursor-pointer"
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
                            <div className="mt-2 rounded-2xl bg-[#050508] ring-1 ring-white/[0.09] p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                              {Object.entries(rec.details).map(([k, v]) => (
                                <div key={k} className="space-y-0.5 min-w-0">
                                  <span className="font-mono-code text-[10px] uppercase tracking-wider text-rose-300 block">
                                    {k}
                                  </span>
                                  <span className="font-mono-code text-[11px] text-zinc-300 break-words block">
                                    {v}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono-code text-xs whitespace-nowrap">
                        {rec.bounty ? (
                          <span className="rounded-full bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25 px-2.5 py-0.5 font-semibold">
                            {rec.bounty}
                          </span>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>

                      <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                        {rec.labSlug ? (
                          <button
                            type="button"
                            onClick={() => onOpenLabArticle(rec.labSlug!, rec.labShard)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F0] hover:bg-white text-[#050505] px-3 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <span>Baca PoC</span>
                            <ArrowUpRight size={12} weight="light" />
                          </button>
                        ) : rec.hasLocalWriteup && rec.reportId ? (
                          <button
                            type="button"
                            onClick={() => onOpenReport(rec.reportId!)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F0] hover:bg-white text-[#050505] px-3 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <span>Baca WU</span>
                            <ArrowUpRight size={12} weight="light" />
                          </button>
                        ) : (
                          <a
                            href={rec.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] px-3 py-1 font-mono-code text-[11px] text-zinc-200 transition-colors"
                          >
                            <span>Buka</span>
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
          /* Clean Cards View */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pageRecords.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.08] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[10px]">
                      <span className="rounded bg-rose-500/15 text-rose-300 px-2 py-0.5">
                        {rec.category}
                      </span>
                      {rec.program && (
                        <span className="rounded bg-white/[0.06] text-zinc-200 px-2 py-0.5 truncate max-w-[160px]">
                          {rec.program}
                        </span>
                      )}
                    </div>
                    {rec.bounty && (
                      <span className="font-mono-code text-xs font-semibold text-emerald-300">
                        {rec.bounty}
                      </span>
                    )}
                  </div>

                  <h3 className="font-medium text-sm sm:text-base text-zinc-100 leading-snug">
                    {rec.title}
                  </h3>

                  {rec.details && Object.keys(rec.details).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {Object.entries(rec.details)
                        .slice(0, 3)
                        .map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded-md bg-white/[0.035] px-2 py-0.5 font-mono-code text-[10px] text-zinc-400 truncate max-w-[260px]"
                          >
                            {k}: {v}
                          </span>
                        ))}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
                  <span className="truncate">
                    {rec.authors || rec.sourceLabel} {rec.date ? `· ${rec.date}` : ''}
                  </span>
                  {rec.labSlug ? (
                    <button
                      type="button"
                      onClick={() => onOpenLabArticle(rec.labSlug!, rec.labShard)}
                      className="text-rose-300 hover:text-white cursor-pointer"
                    >
                      Baca PoC →
                    </button>
                  ) : rec.hasLocalWriteup && rec.reportId ? (
                    <button
                      type="button"
                      onClick={() => onOpenReport(rec.reportId!)}
                      className="text-rose-300 hover:text-white cursor-pointer"
                    >
                      Baca Full WU →
                    </button>
                  ) : (
                    <a
                      href={rec.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-zinc-300 hover:text-white inline-flex items-center gap-1"
                    >
                      <span>Buka</span>
                      <ArrowSquareOut size={12} weight="light" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Crisp Pagination Bar */}
        {activeSource !== 'labs' && filteredRecords.length > 0 && (
          <div className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono-code text-xs text-zinc-400">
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
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 320, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-35 px-3 py-1.5 text-zinc-200 cursor-pointer disabled:cursor-default"
                >
                  <ArrowLeft size={12} weight="light" />
                  <span>Sebelumnya</span>
                </button>

                {pageNumbers.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      setPage(num);
                      window.scrollTo({ top: 320, behavior: 'smooth' });
                    }}
                    className={`w-8 h-8 rounded-full text-xs transition-colors cursor-pointer ${
                      num === safePage
                        ? 'bg-[#F4F4F0] text-[#050505] font-bold'
                        : 'bg-white/[0.04] text-zinc-400 hover:bg-white/[0.1] hover:text-white'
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
                    window.scrollTo({ top: 320, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-35 px-3 py-1.5 text-zinc-200 cursor-pointer disabled:cursor-default"
                >
                  <span>Berikutnya</span>
                  <ArrowRight size={12} weight="light" />
                </button>
              </div>
            )}
          </div>
        )}
      </BezelCard>
    </section>
  );
}

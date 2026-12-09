import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Check,
  Clock,
  Copy,
  CurrencyDollar,
  DownloadSimple,
  Globe,
  MagnifyingGlass,
  Prohibit,
  ShieldCheck,
  Target,
} from '@phosphor-icons/react';
import type { BountyDirectoryBundle, BountyDirectoryProgram } from '../../types/archive';

interface BountySourcesHubProps {
  bundle: BountyDirectoryBundle | null;
  loading: boolean;
  onNotify: (msg: string) => void;
}

type BountySort = 'priority' | 'bounty' | 'scopes' | 'name';

const PAGE_SIZE = 36;

function formatHours(h?: number | null): string {
  if (h == null || Number.isNaN(h) || h <= 0) return '—';
  if (h < 24) return `${Math.round(h)} jam`;
  const days = h / 24;
  return days >= 10 ? `${Math.round(days)} hari` : `${days.toFixed(1)} hari`;
}

export function BountySourcesHub({ bundle, loading, onNotify }: BountySourcesHubProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [onlyPaid, setOnlyPaid] = useState(false);
  const [onlySwag, setOnlySwag] = useState(false);
  const [onlySafeHarbor, setOnlySafeHarbor] = useState(false);
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [sortBy, setSortBy] = useState<BountySort>('priority');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedScope, setCopiedScope] = useState<string | null>(null);

  const platforms = bundle?.platforms ?? [];
  const programs = bundle?.programs ?? [];
  const categories = ['All', 'Web2', 'Web3', 'Mobile', 'Cloud', 'Hardware', 'AI'];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = programs.filter((p) => {
      if (selectedPlatform !== 'All' && !p.sources.includes(selectedPlatform)) return false;
      if (onlyPaid && !p.offersBounty) return false;
      if (onlySwag && !p.offersSwag) return false;
      if (onlySafeHarbor && !p.safeHarbor) return false;
      if (selectedCat !== 'All' && !p.categories.includes(selectedCat)) return false;
      if (!q) return true;
      const hay = `${p.name} ${p.description} ${p.sources.join(' ')} ${p.categories.join(' ')} ${p.scopes.join(' ')} ${p.policyExcerpt}`.toLowerCase();
      return hay.includes(q);
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'bounty') {
        return b.maxBounty - a.maxBounty || b.scopeCount - a.scopeCount || a.name.localeCompare(b.name);
      }
      if (sortBy === 'scopes') {
        return b.scopeCount - a.scopeCount || b.maxBounty - a.maxBounty || a.name.localeCompare(b.name);
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      const aRich = a.sources.includes('BugBountyDirectory') ? 0 : 1;
      const bRich = b.sources.includes('BugBountyDirectory') ? 0 : 1;
      if (aRich !== bRich) return aRich - bRich;
      const aPaid = a.offersBounty ? 0 : 1;
      const bPaid = b.offersBounty ? 0 : 1;
      if (aPaid !== bPaid) return aPaid - bPaid;
      return b.maxBounty - a.maxBounty || b.scopeCount - a.scopeCount || a.name.localeCompare(b.name);
    });
    return sorted;
  }, [programs, selectedPlatform, onlyPaid, onlySwag, onlySafeHarbor, selectedCat, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeProgram: BountyDirectoryProgram | null = useMemo(() => {
    if (selectedId) {
      const found = filtered.find((p) => p.id === selectedId) ?? programs.find((p) => p.id === selectedId);
      if (found) return found;
    }
    return pageItems[0] ?? filtered[0] ?? null;
  }, [selectedId, filtered, programs, pageItems]);

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedScope(label);
      onNotify(`${label} disalin`);
      window.setTimeout(() => setCopiedScope(null), 1600);
    } catch {
      // ignore
    }
  };

  const downloadScopeTxt = (prog: BountyDirectoryProgram) => {
    const lines = prog.scopes.length > 0 ? prog.scopes : (prog.inScopeDetailed ?? []).map((x) => x.target);
    if (lines.length === 0) return;
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prog.slug}-scope.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Scope ${prog.name} (${lines.length} target) diunduh`);
  };

  const structuredScopes = useMemo(() => {
    if (!activeProgram) return [];
    if (activeProgram.inScopeDetailed && activeProgram.inScopeDetailed.length > 0) {
      return activeProgram.inScopeDetailed;
    }
    return activeProgram.scopes.map((sc) => ({
      target: sc,
      assetType: 'ASSET',
      eligibleForBounty: activeProgram.offersBounty,
      maxSeverity: '',
      instruction: '',
    }));
  }, [activeProgram]);

  return (
    <div className="space-y-6">
      {/* Summary Header Strip */}
      <div className="modern-panel rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold text-white">
            Direktori Lengkap Program Bug Bounty &amp; Detail Scope
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            Ekstraksi penuh <span className="text-zinc-200 font-medium">BugBountyDirectory.com</span>{' '}
            + feed live <span className="text-zinc-200 font-medium">HackerOne</span>,{' '}
            <span className="text-zinc-200 font-medium">Bugcrowd</span>,{' '}
            <span className="text-zinc-200 font-medium">Intigriti</span> &amp;{' '}
            <span className="text-zinc-200 font-medium">YesWeHack</span> — lengkap dengan SLA
            respon, reward matrix, tabel in-scope, out-of-scope, dan export `.txt` untuk recon.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs shrink-0">
          <span className="rounded-lg border border-white/[0.08] bg-[#09090B] px-3 py-1.5 text-zinc-300">
            Program:{' '}
            <strong className="text-white">
              {(bundle?.totalPrograms ?? programs.length).toLocaleString('id-ID')}
            </strong>
          </span>
          <span className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-emerald-300">
            Paid: <strong>{(bundle?.paidBountyCount ?? 0).toLocaleString('id-ID')}</strong>
          </span>
          <span className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-1.5 text-sky-300">
            Scopes: <strong>{(bundle?.totalScopes ?? 0).toLocaleString('id-ID')}</strong>
          </span>
        </div>
      </div>

      {/* Platform Source Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setSelectedPlatform('All');
            setPage(1);
          }}
          className={`modern-panel modern-card rounded-xl p-3.5 text-left cursor-pointer ${
            selectedPlatform === 'All' ? '!border-white/40 bg-white/[0.06]' : ''
          }`}
        >
          <p className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-400">
            Semua Sumber
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-white tabular-nums">
            {(bundle?.totalPrograms ?? programs.length).toLocaleString('id-ID')}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Terdeduplikasi</p>
        </button>

        {platforms.map((pl) => {
          const active = selectedPlatform === pl.id;
          return (
            <div
              key={pl.id}
              className={`modern-panel modern-card rounded-xl p-3.5 flex flex-col justify-between ${
                active ? '!border-white/40 bg-white/[0.06]' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedPlatform(active ? 'All' : pl.id);
                  setPage(1);
                }}
                className="text-left w-full cursor-pointer"
              >
                <p className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-400 truncate">
                  {pl.name}
                </p>
                <p className="mt-1 font-display text-xl font-semibold text-white tabular-nums">
                  {pl.programCount.toLocaleString('id-ID')}
                </p>
              </button>
              <div className="mt-1.5 flex items-center justify-between font-mono-code text-[10px] text-zinc-500">
                <span className="text-emerald-400">{pl.paidCount} paid</span>
                <a
                  href={pl.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-zinc-400 hover:text-white"
                >
                  <span>Portal</span>
                  <ArrowSquareOut size={10} />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="modern-panel rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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
              placeholder="Cari program, domain scope (*.example.com), Web3, atau kebijakan..."
              className="w-full rounded-lg border border-white/[0.09] bg-[#09090B] pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOnlyPaid((v) => !v);
                setPage(1);
              }}
              className={`rounded-lg border px-2.5 py-1.5 font-mono-code text-[11px] cursor-pointer ${
                onlyPaid
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/[0.09] bg-white/[0.03] text-zinc-400 hover:text-white'
              }`}
            >
              Paid Bounty
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlySwag((v) => !v);
                setPage(1);
              }}
              className={`rounded-lg border px-2.5 py-1.5 font-mono-code text-[11px] cursor-pointer ${
                onlySwag
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                  : 'border-white/[0.09] bg-white/[0.03] text-zinc-400 hover:text-white'
              }`}
            >
              Swag
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlySafeHarbor((v) => !v);
                setPage(1);
              }}
              className={`rounded-lg border px-2.5 py-1.5 font-mono-code text-[11px] cursor-pointer ${
                onlySafeHarbor
                  ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                  : 'border-white/[0.09] bg-white/[0.03] text-zinc-400 hover:text-white'
              }`}
            >
              Safe Harbor
            </button>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as BountySort);
                setPage(1);
              }}
              className="rounded-lg border border-white/[0.09] bg-[#09090B] px-2.5 py-1.5 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
            >
              <option value="priority">Urut: Terlengkap &amp; Bounty</option>
              <option value="bounty">Max Bounty Tertinggi</option>
              <option value="scopes">Scope Terbanyak</option>
              <option value="name">Nama (A-Z)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCat(cat);
                setPage(1);
              }}
              className={`rounded-lg px-2.5 py-1 font-mono-code text-[11px] border cursor-pointer ${
                selectedCat === cat
                  ? 'border-white/30 bg-white text-zinc-950 font-semibold'
                  : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Program Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 modern-panel rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/[0.07] flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
            <span>{filtered.length.toLocaleString('id-ID')} program</span>
            <span>
              Hal {safePage}/{totalPages}
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center font-mono-code text-xs text-zinc-400">
              MEMUAT DIREKTORI BUG BOUNTY...
            </div>
          ) : pageItems.length === 0 ? (
            <div className="p-10 text-center text-xs text-zinc-400">
              Tidak ada program yang cocok.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-[76vh] overflow-y-auto">
              {pageItems.map((prog) => {
                const active = activeProgram?.id === prog.id;
                return (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => setSelectedId(prog.id)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      active ? 'bg-white/[0.08]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-sm text-zinc-100 truncate">{prog.name}</p>
                      {prog.maxBounty > 0 ? (
                        <span className="font-mono-code text-[11px] font-semibold text-emerald-400 shrink-0">
                          ${Math.round(prog.maxBounty).toLocaleString('en-US')}
                        </span>
                      ) : (
                        <span
                          className={`font-mono-code text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${
                            prog.offersBounty
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-white/[0.08] bg-white/[0.03] text-zinc-400'
                          }`}
                        >
                          {prog.rewardType}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono-code text-[10px] text-zinc-400">
                      {prog.sources.map((src) => (
                        <span
                          key={src}
                          className="rounded border border-white/[0.07] bg-[#09090B] px-1.5 py-0.5 text-zinc-300"
                        >
                          {src}
                        </span>
                      ))}
                      {prog.scopeCount > 0 && (
                        <span className="text-sky-400">{prog.scopeCount} scope</span>
                      )}
                      {prog.safeHarbor && <span className="text-violet-300">Safe Harbor</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="px-4 py-2.5 border-t border-white/[0.07] flex items-center justify-between font-mono-code text-xs">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
              >
                <ArrowLeft size={12} />
                <span>Prev</span>
              </button>
              <span className="text-zinc-400">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-md border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
              >
                <span>Next</span>
                <ArrowRight size={12} />
              </button>
            </div>
          )}
        </div>

        {/* Right Detailed Program Dossier */}
        <div className="lg:col-span-8 lg:sticky lg:top-20">
          {activeProgram ? (
            <div className="modern-panel rounded-xl p-5 sm:p-7 space-y-6">
              {/* Top Identity */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-white/[0.07]">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[11px]">
                    {activeProgram.sources.map((src) => (
                      <span
                        key={src}
                        className="rounded-md border border-white/[0.12] bg-white/[0.05] px-2 py-0.5 text-zinc-100"
                      >
                        {src}
                      </span>
                    ))}
                    <span
                      className={`rounded-md border px-2 py-0.5 ${
                        activeProgram.offersBounty
                          ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/[0.08] bg-white/[0.03] text-zinc-400'
                      }`}
                    >
                      {activeProgram.rewardType}
                    </span>
                    {activeProgram.safeHarbor && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-violet-500/35 bg-violet-500/15 px-2 py-0.5 text-violet-200">
                        <ShieldCheck size={12} />
                        Safe Harbor
                      </span>
                    )}
                    {activeProgram.managed && (
                      <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-sky-300">
                        Managed Triage
                      </span>
                    )}
                    {activeProgram.allowsSplitting && (
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-200">
                        Bounty Splitting
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                    {activeProgram.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[10px]">
                    {activeProgram.categories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 text-zinc-400"
                      >
                        {cat}
                      </span>
                    ))}
                    {activeProgram.submissionState && (
                      <span className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 text-emerald-400 uppercase">
                        Status: {activeProgram.submissionState}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeProgram.officialUrl && (
                    <a
                      href={activeProgram.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 px-3.5 py-2 text-xs font-semibold transition-colors"
                    >
                      <span>Buka Program Resmi</span>
                      <ArrowSquareOut size={13} />
                    </a>
                  )}
                  {activeProgram.directoryUrl &&
                    activeProgram.directoryUrl !== activeProgram.officialUrl && (
                      <a
                        href={activeProgram.directoryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] px-3 py-2 text-xs text-zinc-200"
                      >
                        <span>BugBountyDirectory</span>
                        <ArrowSquareOut size={13} />
                      </a>
                    )}
                </div>
              </div>

              {/* SLA & Program Metrics Bar */}
              {(activeProgram.avgResponseHours ||
                activeProgram.avgBountyHours ||
                activeProgram.avgResolveHours ||
                activeProgram.responseEfficiency != null) && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-code">
                  <div className="rounded-lg border border-white/[0.07] bg-[#09090B] p-3">
                    <span className="text-[10px] uppercase text-zinc-500 flex items-center gap-1">
                      <Clock size={11} /> First Response
                    </span>
                    <strong className="mt-1 block text-sm text-zinc-100">
                      {formatHours(activeProgram.avgResponseHours)}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-[#09090B] p-3">
                    <span className="text-[10px] uppercase text-zinc-500 block">Time to Bounty</span>
                    <strong className="mt-1 block text-sm text-emerald-400">
                      {formatHours(activeProgram.avgBountyHours)}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-[#09090B] p-3">
                    <span className="text-[10px] uppercase text-zinc-500 block">Time to Resolve</span>
                    <strong className="mt-1 block text-sm text-zinc-100">
                      {formatHours(activeProgram.avgResolveHours)}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-[#09090B] p-3">
                    <span className="text-[10px] uppercase text-zinc-500 block">Efficiency</span>
                    <strong className="mt-1 block text-sm text-sky-300">
                      {activeProgram.responseEfficiency != null
                        ? `${activeProgram.responseEfficiency}%`
                        : '—'}
                    </strong>
                  </div>
                </div>
              )}

              {activeProgram.description && (
                <p className="text-sm text-zinc-300 leading-relaxed">{activeProgram.description}</p>
              )}

              {/* Reward Tiers Matrix */}
              {(Object.keys(activeProgram.rewardTiers).length > 0 ||
                activeProgram.maxBounty > 0 ||
                (activeProgram.minBounty ?? 0) > 0) && (
                <div className="space-y-2.5">
                  <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <CurrencyDollar size={13} className="text-emerald-400" />
                    Struktur Reward &amp; Range Bounty
                  </p>
                  {Object.keys(activeProgram.rewardTiers).length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(['low', 'medium', 'high', 'critical'] as const)
                        .filter((tier) => activeProgram.rewardTiers[tier])
                        .map((tier) => (
                          <div
                            key={tier}
                            className="rounded-lg border border-white/[0.08] bg-[#09090B] p-3"
                          >
                            <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                              {tier}
                            </span>
                            <span className="font-mono-code text-xs font-semibold text-emerald-300 mt-1 block">
                              {activeProgram.rewardTiers[tier]}
                            </span>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 font-mono-code text-xs text-emerald-300">
                      {(activeProgram.minBounty ?? 0) > 0
                        ? `Range Bounty: $${Math.round(activeProgram.minBounty!).toLocaleString('en-US')} – $${Math.round(activeProgram.maxBounty).toLocaleString('en-US')}`
                        : `Maksimum Bounty hingga $${Math.round(activeProgram.maxBounty).toLocaleString('en-US')}`}
                    </div>
                  )}
                </div>
              )}

              {/* Structured In-Scope Targets Table */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <Target size={13} className="text-sky-400" />
                    In-Scope Targets ({activeProgram.scopeCount.toLocaleString('id-ID')})
                  </p>
                  {structuredScopes.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            `Scope ${activeProgram.name}`,
                            structuredScopes.map((s) => s.target).join('\n')
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-white/[0.09] bg-white/[0.04] hover:bg-white/[0.09] px-2.5 py-1 font-mono-code text-[10px] text-zinc-200 cursor-pointer"
                      >
                        {copiedScope === `Scope ${activeProgram.name}` ? (
                          <Check size={11} className="text-emerald-400" />
                        ) : (
                          <Copy size={11} />
                        )}
                        <span>Salin Semua</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadScopeTxt(activeProgram)}
                        className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 px-2.5 py-1 font-mono-code text-[10px] text-sky-200 cursor-pointer"
                      >
                        <DownloadSimple size={11} />
                        <span>Export .txt</span>
                      </button>
                    </div>
                  )}
                </div>

                {structuredScopes.length > 0 ? (
                  <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#09090B]">
                    {structuredScopes.map((sc, idx) => (
                      <div key={idx} className="px-3.5 py-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 font-mono-code text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <Globe size={12} className="text-zinc-500 shrink-0" />
                            <span className="text-zinc-100 truncate">{sc.target}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[9px] text-zinc-400 uppercase">
                              {sc.assetType || 'ASSET'}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[9px] uppercase ${
                                sc.eligibleForBounty
                                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                  : 'border-white/[0.08] bg-white/[0.03] text-zinc-500'
                              }`}
                            >
                              {sc.eligibleForBounty ? 'Bounty' : 'No Bounty'}
                            </span>
                            {sc.maxSeverity && (
                              <span className="rounded border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[9px] text-amber-200 uppercase">
                                {sc.maxSeverity}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => copyText(sc.target, sc.target)}
                              className="text-zinc-500 hover:text-white cursor-pointer"
                              title="Salin target"
                            >
                              <Copy size={12} />
                            </button>
                          </div>
                        </div>
                        {sc.instruction && (
                          <p className="text-[11px] text-zinc-500 pl-5 leading-relaxed">
                            {sc.instruction}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 font-mono-code">
                    Lihat daftar aset scope lengkap pada halaman resmi program.
                  </p>
                )}
              </div>

              {/* Out-of-Scope Warning */}
              {activeProgram.outOfScope && activeProgram.outOfScope.length > 0 && (
                <div className="rounded-lg border border-rose-500/25 bg-rose-500/5 p-4 space-y-2">
                  <p className="font-mono-code text-[10px] uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                    <Prohibit size={13} />
                    Out of Scope ({activeProgram.outOfScope.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5 font-mono-code text-[11px]">
                    {activeProgram.outOfScope.map((oos, i) => (
                      <span
                        key={i}
                        className="rounded border border-rose-500/20 bg-[#09090B] px-2 py-0.5 text-rose-200/80 break-all"
                      >
                        {oos}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Full Policy Excerpt */}
              {activeProgram.policyExcerpt && (
                <div className="rounded-lg border border-white/[0.08] bg-[#09090B] p-4 space-y-2">
                  <p className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                    Kebijakan &amp; Panduan Disclosure Lengkap
                  </p>
                  <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed whitespace-pre-line">
                    {activeProgram.policyExcerpt}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="modern-panel rounded-xl p-12 text-center text-sm text-zinc-400">
              Pilih program di sebelah kiri untuk melihat dossier lengkap.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

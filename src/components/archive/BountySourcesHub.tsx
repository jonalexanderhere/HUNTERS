import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Check,
  Copy,
  CurrencyDollar,
  Globe,
  MagnifyingGlass,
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
      // priority: BugBountyDirectory rich policy + paid + maxBounty + scopes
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

  return (
    <div className="space-y-6">
      {/* Summary Header Strip */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-100">
            Direktori Sumber &amp; Platform Bug Bounty Aktif
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            Hasil ekstraksi penuh dari{' '}
            <span className="text-zinc-200 font-medium">BugBountyDirectory.com</span> dan feed
            langsung <span className="text-zinc-200 font-medium">HackerOne</span>,{' '}
            <span className="text-zinc-200 font-medium">Bugcrowd</span>,{' '}
            <span className="text-zinc-200 font-medium">Intigriti</span> &amp;{' '}
            <span className="text-zinc-200 font-medium">YesWeHack</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs shrink-0">
          <span className="rounded border border-zinc-800 bg-[#09090B] px-3 py-1.5 text-zinc-300">
            Program Unik:{' '}
            <strong className="text-zinc-100">
              {(bundle?.totalPrograms ?? programs.length).toLocaleString('id-ID')}
            </strong>
          </span>
          <span className="rounded border border-zinc-800 bg-[#09090B] px-3 py-1.5 text-zinc-300">
            Paid Bounty:{' '}
            <strong className="text-emerald-400">
              {(bundle?.paidBountyCount ?? 0).toLocaleString('id-ID')}
            </strong>
          </span>
          <span className="rounded border border-zinc-800 bg-[#09090B] px-3 py-1.5 text-zinc-300">
            In-Scope Assets:{' '}
            <strong className="text-sky-400">
              {(bundle?.totalScopes ?? 0).toLocaleString('id-ID')}
            </strong>
          </span>
        </div>
      </div>

      {/* Platform Source Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setSelectedPlatform('All');
            setPage(1);
          }}
          className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
            selectedPlatform === 'All'
              ? 'border-zinc-200 bg-zinc-900'
              : 'border-zinc-800 bg-[#111113] hover:border-zinc-700'
          }`}
        >
          <p className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-400">
            Semua Sumber
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-zinc-100 tabular-nums">
            {(bundle?.totalPrograms ?? programs.length).toLocaleString('id-ID')}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Terdeduplikasi</p>
        </button>

        {platforms.map((pl) => {
          const active = selectedPlatform === pl.id;
          return (
            <div
              key={pl.id}
              className={`rounded-lg border p-3.5 flex flex-col justify-between transition-colors ${
                active
                  ? 'border-zinc-200 bg-zinc-900'
                  : 'border-zinc-800 bg-[#111113] hover:border-zinc-700'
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
                <p className="mt-1 font-display text-xl font-semibold text-zinc-100 tabular-nums">
                  {pl.programCount.toLocaleString('id-ID')}
                </p>
              </button>
              <div className="mt-1.5 flex items-center justify-between font-mono-code text-[10px] text-zinc-500">
                <span className="text-emerald-400">{pl.paidCount} paid</span>
                <a
                  href={pl.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-zinc-400 hover:text-zinc-100"
                  title={`Buka ${pl.name}`}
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
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-3">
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
              className="w-full rounded-md border border-zinc-800 bg-[#09090B] pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOnlyPaid((v) => !v);
                setPage(1);
              }}
              className={`rounded-md border px-2.5 py-1.5 font-mono-code text-[11px] transition-colors cursor-pointer ${
                onlyPaid
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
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
              className={`rounded-md border px-2.5 py-1.5 font-mono-code text-[11px] transition-colors cursor-pointer ${
                onlySwag
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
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
              className={`rounded-md border px-2.5 py-1.5 font-mono-code text-[11px] transition-colors cursor-pointer ${
                onlySafeHarbor
                  ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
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
              className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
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
              className={`rounded px-2.5 py-1 font-mono-code text-[11px] border transition-colors cursor-pointer ${
                selectedCat === cat
                  ? 'border-zinc-200 bg-zinc-100 text-zinc-950 font-semibold'
                  : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Program Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
            <span>{filtered.length.toLocaleString('id-ID')} program cocok</span>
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
              Tidak ada program yang cocok dengan filter saat ini.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80 max-h-[72vh] overflow-y-auto">
              {pageItems.map((prog) => {
                const active = activeProgram?.id === prog.id;
                return (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => setSelectedId(prog.id)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      active ? 'bg-zinc-800/80' : 'hover:bg-zinc-900/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-sm text-zinc-100 truncate">{prog.name}</p>
                      {prog.maxBounty > 0 ? (
                        <span className="font-mono-code text-[11px] font-semibold text-emerald-400 shrink-0">
                          Up to ${Math.round(prog.maxBounty).toLocaleString('en-US')}
                        </span>
                      ) : (
                        <span
                          className={`font-mono-code text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${
                            prog.offersBounty
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-zinc-800 bg-zinc-900 text-zinc-400'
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
                          className="rounded border border-zinc-800 bg-[#09090B] px-1.5 py-0.5 text-zinc-300"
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
            <div className="px-4 py-2.5 border-t border-zinc-800 flex items-center justify-between font-mono-code text-xs">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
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
                className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
              >
                <span>Next</span>
                <ArrowRight size={12} />
              </button>
            </div>
          )}
        </div>

        {/* Right Sticky Detail Panel */}
        <div className="lg:col-span-7 lg:sticky lg:top-20">
          {activeProgram ? (
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-zinc-800">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[11px]">
                    {activeProgram.sources.map((src) => (
                      <span
                        key={src}
                        className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-200"
                      >
                        {src}
                      </span>
                    ))}
                    <span
                      className={`rounded border px-2 py-0.5 ${
                        activeProgram.offersBounty
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      {activeProgram.rewardType}
                    </span>
                    {activeProgram.safeHarbor && (
                      <span className="inline-flex items-center gap-1 rounded border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-violet-300">
                        <ShieldCheck size={12} />
                        Safe Harbor
                      </span>
                    )}
                    {activeProgram.categories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded border border-zinc-800 bg-[#09090B] px-2 py-0.5 text-zinc-400"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100">
                    {activeProgram.name}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeProgram.officialUrl && (
                    <a
                      href={activeProgram.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 px-3.5 py-1.5 text-xs font-semibold"
                    >
                      <span>Buka Program</span>
                      <ArrowSquareOut size={13} />
                    </a>
                  )}
                  {activeProgram.directoryUrl &&
                    activeProgram.directoryUrl !== activeProgram.officialUrl && (
                      <a
                        href={activeProgram.directoryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200"
                      >
                        <span>BugBountyDirectory</span>
                        <ArrowSquareOut size={13} />
                      </a>
                    )}
                </div>
              </div>

              {activeProgram.description && (
                <p className="text-sm text-zinc-300 leading-relaxed">{activeProgram.description}</p>
              )}

              {/* Reward Tiers Matrix */}
              {(Object.keys(activeProgram.rewardTiers).length > 0 || activeProgram.maxBounty > 0) && (
                <div className="space-y-2">
                  <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <CurrencyDollar size={13} className="text-emerald-400" />
                    Reward Tiers &amp; Maksimum Bounty
                  </p>
                  {Object.keys(activeProgram.rewardTiers).length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['low', 'medium', 'high', 'critical'] as const)
                        .filter((tier) => activeProgram.rewardTiers[tier])
                        .map((tier) => (
                          <div
                            key={tier}
                            className="rounded-md border border-zinc-800 bg-[#09090B] p-2.5"
                          >
                            <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                              {tier}
                            </span>
                            <span className="font-mono-code text-xs font-semibold text-emerald-300 mt-0.5 block">
                              {activeProgram.rewardTiers[tier]}
                            </span>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <p className="font-mono-code text-sm font-semibold text-emerald-400">
                      Hingga ${Math.round(activeProgram.maxBounty).toLocaleString('en-US')}
                    </p>
                  )}
                </div>
              )}

              {/* Policy Excerpt */}
              {activeProgram.policyExcerpt && (
                <div className="rounded-md border border-zinc-800 bg-[#09090B] p-4 space-y-1.5">
                  <p className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                    Kebijakan &amp; Aturan Disclosure
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {activeProgram.policyExcerpt}
                  </p>
                </div>
              )}

              {/* In-Scope Assets */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <Target size={13} className="text-sky-400" />
                    In-Scope Targets ({activeProgram.scopeCount.toLocaleString('id-ID')})
                  </p>
                  {activeProgram.scopes.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          `Scope ${activeProgram.name}`,
                          activeProgram.scopes.join('\n')
                        )
                      }
                      className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1 font-mono-code text-[10px] text-zinc-200 cursor-pointer"
                    >
                      {copiedScope === `Scope ${activeProgram.name}` ? (
                        <Check size={11} className="text-emerald-400" />
                      ) : (
                        <Copy size={11} />
                      )}
                      <span>Salin Semua Scope</span>
                    </button>
                  )}
                </div>

                {activeProgram.scopes.length > 0 ? (
                  <div className="max-h-60 overflow-y-auto divide-y divide-zinc-800/70 rounded-md border border-zinc-800 bg-[#09090B]">
                    {activeProgram.scopes.map((sc, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2 flex items-center justify-between gap-2 font-mono-code text-xs text-zinc-200"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0 truncate">
                          <Globe size={12} className="text-zinc-500 shrink-0" />
                          <span className="truncate">{sc}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(sc, sc)}
                          className="text-zinc-500 hover:text-zinc-100 shrink-0 cursor-pointer"
                          title="Salin target"
                        >
                          <Copy size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 font-mono-code">
                    Lihat daftar aset scope lengkap pada halaman resmi program.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-12 text-center text-sm text-zinc-400">
              Pilih program di sebelah kiri untuk melihat scope, payout tier, dan tautan resmi.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  MagnifyingGlass,
  ShieldCheck,
  ThumbsUp,
} from '@phosphor-icons/react';
import type { BypassCategoryEntry } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';

interface BypassLibraryHubProps {
  bypasses: BypassCategoryEntry[];
  localWriteupIds: Set<number>;
  loading: boolean;
  onOpenReport: (reportId: number) => void;
}

export function BypassLibraryHub({
  bypasses,
  localWriteupIds,
  loading,
  onOpenReport,
}: BypassLibraryHubProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [query, setQuery] = useState('');

  const activeCategory = useMemo(
    () => bypasses.find((b) => b.slug === selectedSlug) ?? null,
    [bypasses, selectedSlug]
  );

  const visibleReports = useMemo(() => {
    const pool = activeCategory
      ? activeCategory.reports.map((r) => ({ ...r, categoryTitle: activeCategory.title }))
      : bypasses.flatMap((b) =>
          b.reports.map((r) => ({ ...r, categoryTitle: b.title }))
        );

    const seen = new Set<number>();
    const deduped = pool.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

    const q = query.trim().toLowerCase();
    if (!q) return deduped;
    return deduped.filter((r) =>
      `${r.title} ${r.program} ${r.weakness} ${r.categoryTitle}`.toLowerCase().includes(q)
    );
  }, [bypasses, activeCategory, query]);

  return (
    <section className="pt-28 pb-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
      <div>
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          <Eyebrow tone="crimson">THE BYPASS LIBRARY</Eyebrow>
          <Eyebrow tone="emerald">
            {bypasses.length || 18} KATEGORI PROTEKSI · 2.194 KASUS NYATA
          </Eyebrow>
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F4F4F0]">
          Perpustakaan Bypass Proteksi &amp; Filter
        </h1>
        <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-3xl leading-relaxed">
          Kumpulan laporan nyata tempat peneliti keamanan berhasil melewati mekanisme
          perlindungan (WAF, CSP, 2FA, CORS, SSO, filter sanitasi, hingga perbaikan patch
          sebelumnya), dikelompokkan berdasarkan jenis proteksi yang dilewati.
        </p>
      </div>

      {/* 18 Protection Categories */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setSelectedSlug('all')}
          className={`rounded-2xl p-5 text-left ring-1 transition-all cursor-pointer ${
            selectedSlug === 'all'
              ? 'bg-rose-500/15 ring-rose-500/40 text-white'
              : 'bg-[#0B0B0E] ring-white/[0.08] hover:ring-white/[0.18] text-zinc-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-code text-[10px] uppercase tracking-wider text-rose-300">
              SEMUA PROTEKSI
            </span>
            <ShieldCheck size={16} className="text-rose-400" />
          </div>
          <p className="font-display text-xl font-medium text-zinc-100 mt-1.5">
            Seluruh Kasus Bypass
          </p>
          <p className="text-xs text-zinc-400 mt-1.5">
            Gabungan seluruh teknik bypass dari 18 kategori proteksi keamanan.
          </p>
        </button>

        {bypasses.map((b) => {
          const active = selectedSlug === b.slug;
          return (
            <button
              key={b.slug}
              type="button"
              onClick={() => setSelectedSlug(active ? 'all' : b.slug)}
              className={`rounded-2xl p-5 text-left ring-1 transition-all cursor-pointer ${
                active
                  ? 'bg-rose-500/15 ring-rose-500/40 text-white'
                  : 'bg-[#0B0B0E] ring-white/[0.08] hover:ring-white/[0.18] text-zinc-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                  /bypasses/{b.slug}
                </span>
                <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 font-mono-code text-[11px] text-emerald-300">
                  {b.reportCount} WU
                </span>
              </div>
              <p className="font-display text-lg sm:text-xl font-medium text-zinc-100 mt-1.5">
                {b.title}
              </p>
              {b.description && (
                <p className="text-xs text-zinc-400 mt-1.5 line-clamp-2 leading-relaxed">
                  {b.description}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Bypass Reports List */}
      <BezelCard innerClassName="p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari studi kasus bypass, program, atau jenis proteksi..."
              className="w-full rounded-xl bg-white/[0.03] ring-1 ring-white/[0.08] focus:ring-rose-500/40 pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
          <span className="font-mono-code text-xs text-zinc-400 shrink-0">
            {visibleReports.length.toLocaleString('id-ID')} studi kasus bypass
          </span>
        </div>

        {loading ? (
          <p className="py-14 text-center font-mono-code text-xs text-zinc-400 animate-pulse">
            MEMUAT BYPASS LIBRARY...
          </p>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {visibleReports.map((rep) => {
              const hasFull = localWriteupIds.has(rep.id);
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => onOpenReport(rep.id)}
                  className="w-full py-4 px-2 sm:px-3 hover:bg-white/[0.03] rounded-xl transition-colors text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="rounded-md bg-rose-500/12 text-rose-300 ring-1 ring-rose-500/25 px-2 py-0.5 font-mono-code text-[10px]">
                        {rep.categoryTitle}
                      </span>
                      {rep.program && (
                        <span className="rounded-md bg-white/[0.06] text-zinc-200 px-2 py-0.5 font-mono-code text-[10px]">
                          {rep.program}
                        </span>
                      )}
                      <span className="font-mono-code text-[10px] uppercase text-zinc-400">
                        {rep.severity}
                      </span>
                      {hasFull && (
                        <span className="rounded-md bg-emerald-500/12 text-emerald-300 px-2 py-0.5 font-mono-code text-[10px]">
                          Full WU
                        </span>
                      )}
                    </div>
                    <h3 className="font-medium text-sm sm:text-base text-zinc-100 group-hover:text-rose-300 transition-colors">
                      {rep.title}
                    </h3>
                    {rep.weakness && (
                      <p className="mt-0.5 font-mono-code text-[11px] text-zinc-500">
                        {rep.weakness} · Report #{rep.id}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 font-mono-code text-xs shrink-0">
                    {rep.bounty && (
                      <span className="rounded-lg bg-emerald-500/10 text-emerald-300 px-2.5 py-1 font-semibold">
                        {rep.bounty}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-zinc-400">
                      <ThumbsUp size={13} className="text-sky-400" />
                      {rep.votes}
                    </span>
                    <ArrowUpRight size={15} className="text-zinc-400 group-hover:text-white" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </BezelCard>
    </section>
  );
}

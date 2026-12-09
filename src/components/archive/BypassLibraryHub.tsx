import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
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

const PAGE_SIZE = 40;

export function BypassLibraryHub({
  bypasses,
  localWriteupIds,
  loading,
  onOpenReport,
}: BypassLibraryHubProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const activeCategory = useMemo(
    () => bypasses.find((b) => b.slug === selectedSlug) ?? null,
    [bypasses, selectedSlug]
  );

  const filteredReports = useMemo(() => {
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

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const shown = filteredReports.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className="pt-8 pb-20 mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
      <div className="space-y-2 pb-5 border-b border-zinc-800/90 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <Eyebrow tone="crimson">The Bypass Library</Eyebrow>
          <Eyebrow tone="emerald">
            {bypasses.length || 18} Proteksi · 2.194 Kasus Nyata
          </Eyebrow>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
          Perpustakaan Bypass Proteksi &amp; Filter
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Studi kasus peneliti melewati WAF, CSP, 2FA, CORS, SSO, maupun patch perbaikan
          sebelumnya, dikelompokkan per kategori proteksi dalam ruang kerja dua kolom.
        </p>
      </div>

      {/* 2-Column Master-Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
          <BezelCard innerClassName="p-4 space-y-2">
            <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 px-2 pb-1">
              KATEGORI PROTEKSI
            </p>

            <div className="max-h-[70vh] overflow-y-auto space-y-1 pr-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedSlug('all');
                  setPage(1);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                  selectedSlug === 'all'
                    ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                    : 'text-zinc-300 hover:bg-white/[0.05]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={14} weight="light" />
                  <span>Semua Proteksi</span>
                </span>
                <span className="font-mono-code text-[10px] opacity-75">
                  {bypasses.length || 18}
                </span>
              </button>

              {bypasses.map((b) => {
                const active = selectedSlug === b.slug;
                return (
                  <button
                    key={b.slug}
                    type="button"
                    onClick={() => {
                      setSelectedSlug(b.slug);
                      setPage(1);
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/35 font-medium'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="truncate">{b.title}</span>
                    <span className="font-mono-code text-[10px] text-zinc-500 shrink-0">
                      {b.reportCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </BezelCard>
        </aside>

        <div className="lg:col-span-8 xl:col-span-9 min-w-0">
          <BezelCard innerClassName="p-4 sm:p-6 space-y-5">
            {activeCategory && (
              <div className="pb-4 border-b border-white/[0.07] space-y-1">
                <span className="font-mono-code text-[10px] uppercase tracking-wider text-rose-300">
                  /bypasses/{activeCategory.slug}
                </span>
                <h2 className="font-display text-2xl font-medium text-zinc-100">
                  {activeCategory.heading || activeCategory.title}
                </h2>
                {activeCategory.description && (
                  <p className="text-xs sm:text-sm text-zinc-400">
                    {activeCategory.description}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <MagnifyingGlass
                  size={15}
                  weight="light"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari studi kasus bypass, program, atau jenis kelemahan..."
                  className="w-full rounded-full bg-white/[0.035] ring-1 ring-white/[0.09] focus:ring-rose-500/40 pl-9.5 pr-4 py-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
              <span className="font-mono-code text-xs text-zinc-400 shrink-0">
                {filteredReports.length.toLocaleString('id-ID')} studi kasus
              </span>
            </div>

            {loading ? (
              <p className="py-14 text-center font-mono-code text-xs text-zinc-400 animate-pulse">
                MEMUAT BYPASS LIBRARY...
              </p>
            ) : shown.length === 0 ? (
              <p className="py-14 text-center text-sm text-zinc-400">
                Tidak ada studi kasus bypass yang cocok.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                      <th className="py-2.5 pr-3">Proteksi &amp; Program</th>
                      <th className="py-2.5 px-3">Judul Laporan</th>
                      <th className="py-2.5 px-3 text-right">Bounty / Votes</th>
                      <th className="py-2.5 pl-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-sm">
                    {shown.map((rep) => {
                      const hasFull = localWriteupIds.has(rep.id);
                      return (
                        <tr
                          key={rep.id}
                          onClick={() => onOpenReport(rep.id)}
                          className="hover:bg-white/[0.03] transition-colors cursor-pointer group align-top"
                        >
                          <td className="py-3.5 pr-3 min-w-[150px]">
                            <span className="block text-xs font-medium text-zinc-200 truncate max-w-[180px]">
                              {rep.program || 'Program'}
                            </span>
                            <span className="mt-1 inline-block rounded bg-rose-500/12 text-rose-300 px-1.5 py-0.5 font-mono-code text-[10px]">
                              {rep.categoryTitle}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <p className="font-medium text-zinc-100 group-hover:text-rose-300 transition-colors">
                              {rep.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 font-mono-code text-[10px] text-zinc-500">
                              <span className="uppercase">{rep.severity}</span>
                              {rep.weakness && <span>· {rep.weakness}</span>}
                              {hasFull && (
                                <span className="rounded bg-emerald-500/12 text-emerald-300 px-1.5 py-0.2">
                                  Full WU
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono-code text-xs whitespace-nowrap">
                            {rep.bounty && (
                              <span className="text-emerald-300 font-semibold block">
                                {rep.bounty}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-zinc-400 text-[11px]">
                              <ThumbsUp size={11} weight="light" className="text-sky-400" />
                              {rep.votes}
                            </span>
                          </td>
                          <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] group-hover:bg-[#F4F4F0] group-hover:text-[#050505] px-3 py-1 font-mono-code text-[11px] text-zinc-200 transition-colors">
                              <span>Buka</span>
                              <ArrowUpRight size={12} weight="light" />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between font-mono-code text-xs text-zinc-400">
                <span>
                  Halaman {safePage} dari {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-35 px-3 py-1.5 text-zinc-200 cursor-pointer"
                  >
                    <ArrowLeft size={12} weight="light" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-35 px-3 py-1.5 text-zinc-200 cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight size={12} weight="light" />
                  </button>
                </div>
              </div>
            )}
          </BezelCard>
        </div>
      </div>
    </section>
  );
}

import { useMemo, useState } from 'react';
import {
  ArrowSquareOut,
  ArrowUpRight,
  Buildings,
  Globe,
  MagnifyingGlass,
  ThumbsUp,
} from '@phosphor-icons/react';
import type { ProgramDetailedEntry, ProgramsBundle } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';

interface ProgramsDirectoryHubProps {
  bundle: ProgramsBundle | null;
  loading: boolean;
  embedded?: boolean;
  onOpenReport: (reportId: number) => void;
}

export function ProgramsDirectoryHub({
  bundle,
  loading,
  embedded = false,
  onOpenReport,
}: ProgramsDirectoryHubProps) {
  const [query, setQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const detailed = bundle?.detailed ?? [];
  const directory = bundle?.directory ?? [];

  const activeProgram: ProgramDetailedEntry | null = useMemo(() => {
    if (selectedSlug) {
      return detailed.find((p) => p.slug === selectedSlug) ?? null;
    }
    return detailed[0] ?? null;
  }, [detailed, selectedSlug]);

  const filteredDirectory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return directory;
    return directory.filter((p) => p.name.toLowerCase().includes(q));
  }, [directory, query]);

  return (
    <div className={embedded ? 'space-y-8' : 'pt-28 pb-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10'}>
      {!embedded && (
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <Eyebrow tone="crimson">
              <Buildings size={12} />
              PROGRAMS &amp; ATTACK SURFACE
            </Eyebrow>
            <Eyebrow tone="emerald">
              {bundle?.totalCount ?? 430} BUG BOUNTY PROGRAMS
            </Eyebrow>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F4F4F0]">
            Direktori 430 Program Bug Bounty &amp; Attack Surface
          </h1>
          <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-3xl leading-relaxed">
            Profil riwayat laporan bug bounty, total pembayaran bounty publik, distribusi kelas
            celah keamanan, serta sampel subdomain pada berbagai organisasi besar.
          </p>
        </div>
      )}

      {/* Top Detailed Programs Strip */}
      {detailed.length > 0 && (
        <div>
          <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-3">
            PROGRAM UTAMA DENGAN PROFIL LENGKAP ({detailed.length} PROGRAM TERATAS)
          </p>
          <div className="flex flex-wrap gap-2">
            {detailed.map((prog) => {
              const active = activeProgram?.slug === prog.slug;
              return (
                <button
                  key={prog.slug}
                  type="button"
                  onClick={() => setSelectedSlug(prog.slug)}
                  className={`rounded-full px-3.5 py-1.5 text-xs transition-all cursor-pointer ${
                    active
                      ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                      : 'bg-white/[0.04] text-zinc-300 ring-1 ring-white/[0.08] hover:bg-white/[0.09]'
                  }`}
                >
                  {prog.name}{' '}
                  <span className={active ? 'text-rose-600' : 'text-zinc-500'}>
                    ({prog.reportCount})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Program Deep Dive */}
      {activeProgram && (
        <BezelCard innerClassName="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-5">
            <div>
              <Eyebrow tone="crimson" className="mb-2">
                PROFIL PROGRAM
              </Eyebrow>
              <h2 className="font-display text-2xl sm:text-4xl font-medium text-zinc-100">
                {activeProgram.name}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {activeProgram.facts.map((f, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-white/[0.04] ring-1 ring-white/[0.08] px-3.5 py-2 font-mono-code"
                >
                  <span className="text-sm font-semibold text-zinc-100 block">
                    {f.value}
                  </span>
                  <span className="text-[10px] uppercase text-zinc-500">{f.label}</span>
                </div>
              ))}
              <a
                href={`https://hexbrainai.com${activeProgram.path}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] ring-1 ring-white/[0.1] px-4 py-2 text-xs text-zinc-200"
              >
                <span>Buka Peta Program</span>
                <ArrowSquareOut size={14} />
              </a>
            </div>
          </div>

          {activeProgram.subdomainsSample.length > 0 && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 mb-2.5 inline-flex items-center gap-1.5">
                <Globe size={13} className="text-sky-400" />
                SAMPEL SUBDOMAIN ATTACK SURFACE ({activeProgram.subdomainCount.toLocaleString('id-ID')} DIKETAHUI)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeProgram.subdomainsSample.map((sub, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-white/[0.035] ring-1 ring-white/[0.07] px-2.5 py-1 font-mono-code text-[11px] text-zinc-300"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeProgram.topReports.length > 0 && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 mb-2.5">
                LAPORAN WRITE-UP TERATAS PADA {activeProgram.name.toUpperCase()}
              </p>
              <div className="divide-y divide-white/[0.05]">
                {activeProgram.topReports.slice(0, 12).map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => onOpenReport(rep.id)}
                    className="w-full py-3 px-2 hover:bg-white/[0.03] rounded-xl text-left flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-100 group-hover:text-rose-300 transition-colors truncate">
                        {rep.title}
                      </p>
                      <p className="font-mono-code text-[11px] text-zinc-500">
                        {rep.weakness} · {rep.severity} · #{rep.id}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 font-mono-code text-xs shrink-0">
                      {rep.bounty && (
                        <span className="text-emerald-300 font-semibold">{rep.bounty}</span>
                      )}
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <ThumbsUp size={12} className="text-sky-400" />
                        {rep.votes}
                      </span>
                      <ArrowUpRight size={14} className="text-zinc-400 group-hover:text-white" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </BezelCard>
      )}

      {/* Complete 430 Programs Directory */}
      <BezelCard innerClassName="p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div>
            <h3 className="font-display text-xl text-zinc-100">
              Indeks Seluruh {directory.length || 430} Program
            </h3>
            <p className="text-xs text-zinc-500">
              Klik program teratas untuk membuka profil lokal atau buka halaman lengkap program.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <MagnifyingGlass
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter 430 program..."
              className="w-full rounded-xl bg-white/[0.04] ring-1 ring-white/[0.08] pl-9.5 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center font-mono-code text-xs text-zinc-400 animate-pulse">
            MEMUAT 430 PROGRAM...
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-[65vh] overflow-y-auto pr-1">
            {filteredDirectory.map((item) => {
              const hasLocal = detailed.some((d) => d.slug === item.slug);
              if (hasLocal) {
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      setSelectedSlug(item.slug);
                      window.scrollTo({ top: 180, behavior: 'smooth' });
                    }}
                    className="flex items-center justify-between gap-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/18 ring-1 ring-rose-500/25 px-3 py-2.5 text-left transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-medium text-zinc-100 truncate">
                      {item.name}
                    </span>
                    <span className="font-mono-code text-[11px] text-rose-300 shrink-0">
                      {item.reportCount}
                    </span>
                  </button>
                );
              }
              return (
                <a
                  key={item.path}
                  href={`https://hexbrainai.com${item.path}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.025] hover:bg-white/[0.06] ring-1 ring-white/[0.06] px-3 py-2.5 text-left transition-colors"
                >
                  <span className="text-xs text-zinc-300 truncate">{item.name}</span>
                  <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-500 shrink-0">
                    {item.reportCount}
                    <ArrowSquareOut size={11} />
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </BezelCard>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle,
  MagnifyingGlass,
  ShieldWarning,
  ThumbsUp,
} from '@phosphor-icons/react';
import type { ReportsIndexBundle, VulnClassEntry } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';

interface DisclosedReportsHubProps {
  classes: VulnClassEntry[];
  reportsBundle: ReportsIndexBundle | null;
  loading: boolean;
  onOpenReport: (reportId: number) => void;
}

const SEV_DOT: Record<string, string> = {
  critical: 'bg-rose-500 text-rose-300',
  high: 'bg-amber-400 text-amber-300',
  medium: 'bg-sky-400 text-sky-300',
  low: 'bg-emerald-400 text-emerald-300',
};

export function DisclosedReportsHub({
  classes,
  reportsBundle,
  loading,
  onOpenReport,
}: DisclosedReportsHubProps) {
  const [selectedClassSlug, setSelectedClassSlug] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [onlyFullOffline, setOnlyFullOffline] = useState<boolean>(false);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(60);

  const selectedClass = useMemo(
    () => classes.find((c) => c.slug === selectedClassSlug) ?? null,
    [classes, selectedClassSlug]
  );

  const reports = reportsBundle?.reports ?? [];

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) => {
      if (selectedClassSlug !== 'all' && r.classSlug !== selectedClassSlug) return false;
      if (severityFilter !== 'all' && r.severity.toLowerCase() !== severityFilter) return false;
      if (onlyFullOffline && !r.hasLocalWriteup) return false;
      if (!q) return true;
      const hay = `${r.id} ${r.title} ${r.program} ${r.weakness} ${r.className ?? ''} ${r.summaryPreview ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [reports, selectedClassSlug, severityFilter, onlyFullOffline, query]);

  const shown = filteredReports.slice(0, limit);

  return (
    <section className="pt-28 pb-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
      <div>
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          <Eyebrow tone="crimson">DISCLOSED BUG BOUNTY REPORTS</Eyebrow>
          <Eyebrow tone="emerald">
            18 VULNERABILITY CLASSES · 217 WEAKNESSES
          </Eyebrow>
          {reportsBundle && (
            <Eyebrow>
              {reportsBundle.fullLocalWriteupCount} FULL WRITE-UP OFFLINE ·{' '}
              {reportsBundle.indexedCount.toLocaleString('id-ID')} TERINDEKS
            </Eyebrow>
          )}
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F4F4F0]">
          Kumpulan Laporan Bug Bounty Publik &amp; Kelas Kerentanan
        </h1>
        <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-3xl leading-relaxed">
          Katalog laporan bug bounty nyata yang telah dideklasifikasi dari ratusan program,
          dikelompokkan ke dalam 18 kelas kerentanan dan 217 tipe kelemahan (CWE) lengkap
          dengan write-up asli peneliti, nilai bounty, dan jumlah dukungan komunitas.
        </p>
      </div>

      {/* 18 Vulnerability Classes Grid */}
      <div>
        <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-zinc-500 mb-3.5">
          PILIH KELAS KERENTANAN (18 KELAS)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setSelectedClassSlug('all');
              setLimit(60);
            }}
            className={`rounded-2xl p-4 text-left ring-1 transition-all cursor-pointer ${
              selectedClassSlug === 'all'
                ? 'bg-rose-500/15 ring-rose-500/40 text-white'
                : 'bg-[#0B0B0E] ring-white/[0.08] hover:ring-white/[0.18] text-zinc-300'
            }`}
          >
            <span className="font-mono-code text-[10px] uppercase tracking-wider text-rose-300">
              SEMUA KELAS
            </span>
            <p className="font-display text-lg font-medium text-zinc-100 mt-1">
              Seluruh Laporan Terindeks
            </p>
            <p className="font-mono-code text-xs text-zinc-400 mt-2">
              15.316 laporan publik · {reports.length.toLocaleString('id-ID')} dikurasi
            </p>
          </button>

          {classes.map((cls) => {
            const active = selectedClassSlug === cls.slug;
            return (
              <button
                key={cls.slug}
                type="button"
                onClick={() => {
                  setSelectedClassSlug(active ? 'all' : cls.slug);
                  setLimit(60);
                }}
                className={`rounded-2xl p-4 text-left ring-1 transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-500/15 ring-rose-500/40 text-white'
                    : 'bg-[#0B0B0E] ring-white/[0.08] hover:ring-white/[0.18] text-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                    /{cls.slug}
                  </span>
                  {cls.bountyTotal && (
                    <span className="font-mono-code text-[11px] text-emerald-300">
                      {cls.bountyTotal}
                    </span>
                  )}
                </div>
                <p className="font-display text-base sm:text-lg font-medium text-zinc-100 mt-1 truncate">
                  {cls.name}
                </p>
                <p className="font-mono-code text-xs text-zinc-400 mt-2">
                  {cls.reportCount.toLocaleString('id-ID')} laporan · {cls.weaknessCount} CWE
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Class Breakdown Card */}
      {selectedClass && (
        <BezelCard innerClassName="p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div>
              <Eyebrow tone="crimson" className="mb-2">
                DETAIL KELAS · /{selectedClass.slug.toUpperCase()}
              </Eyebrow>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-zinc-100">
                {selectedClass.name}
              </h2>
            </div>
            <div className="flex flex-wrap gap-4 font-mono-code text-xs">
              {selectedClass.facts.map((f, i) => (
                <div key={i} className="rounded-xl bg-white/[0.04] ring-1 ring-white/[0.08] px-3.5 py-2">
                  <span className="text-zinc-100 font-semibold block">{f.value}</span>
                  <span className="text-zinc-500 text-[10px] uppercase">{f.label}</span>
                </div>
              ))}
            </div>
          </div>

          {selectedClass.weaknesses.length > 0 && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 mb-2.5">
                Tipe Kelemahan (Weaknesses) di Kelas Ini ({selectedClass.weaknesses.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedClass.weaknesses.map((w, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setQuery(w.name)}
                    className="rounded-lg bg-white/[0.04] hover:bg-white/[0.09] ring-1 ring-white/[0.08] px-2.5 py-1 font-mono-code text-[11px] text-zinc-300 cursor-pointer"
                  >
                    {w.name} <span className="text-rose-300">({w.count})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </BezelCard>
      )}

      {/* Search & Reports List */}
      <BezelCard innerClassName="p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(60);
              }}
              placeholder="Cari judul laporan bug bounty, program (Shopify, GitLab, Valve), CWE, atau #ID..."
              className="w-full rounded-xl bg-white/[0.03] ring-1 ring-white/[0.08] focus:ring-rose-500/40 pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => {
                  setSeverityFilter(sev);
                  setLimit(60);
                }}
                className={`rounded-full px-3 py-1.5 font-mono-code text-[11px] uppercase transition-colors cursor-pointer ${
                  severityFilter === sev
                    ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                    : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-200'
                }`}
              >
                {sev === 'all' ? 'Semua Sev' : sev}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setOnlyFullOffline((v) => !v);
                setLimit(60);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-code text-[11px] transition-colors cursor-pointer ${
                onlyFullOffline
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                  : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-200'
              }`}
            >
              <CheckCircle size={13} />
              <span>Full Write-Up Lokal</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between font-mono-code text-xs text-zinc-400">
          <span>
            Menampilkan <strong className="text-zinc-100">{shown.length}</strong> dari{' '}
            <strong className="text-zinc-100">
              {filteredReports.length.toLocaleString('id-ID')}
            </strong>{' '}
            laporan
          </span>
          {filteredReports.length > limit && (
            <button
              type="button"
              onClick={() => setLimit(filteredReports.length)}
              className="rounded-full bg-rose-500/15 hover:bg-rose-500/25 ring-1 ring-rose-500/35 px-3 py-1 text-[11px] text-rose-200 cursor-pointer"
            >
              Tampilkan Semua
            </button>
          )}
        </div>

        {loading ? (
          <p className="py-14 text-center font-mono-code text-xs text-zinc-400 animate-pulse">
            MEMUAT KATALOG LAPORAN BUG BOUNTY...
          </p>
        ) : shown.length === 0 ? (
          <p className="py-14 text-center text-sm text-zinc-400">
            Tidak ada laporan yang cocok dengan filter pencarian.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {shown.map((rep) => {
              const sevStyle = SEV_DOT[rep.severity] ?? 'bg-zinc-500 text-zinc-400';
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => onOpenReport(rep.id)}
                  className="w-full py-4 px-2 sm:px-3 hover:bg-white/[0.03] rounded-xl transition-colors text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider text-zinc-300">
                        <span className={`w-2 h-2 rounded-full ${sevStyle.split(' ')[0]}`} />
                        {rep.severity}
                      </span>
                      {rep.program && (
                        <span className="rounded-md bg-white/[0.06] text-zinc-200 px-2 py-0.5 font-mono-code text-[10px]">
                          {rep.program}
                        </span>
                      )}
                      <span className="font-mono-code text-[10px] text-zinc-500">
                        #{rep.id}
                      </span>
                      {rep.hasLocalWriteup && (
                        <span className="rounded-md bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25 px-2 py-0.5 font-mono-code text-[10px]">
                          Full WU
                        </span>
                      )}
                      {rep.weakness && (
                        <span className="font-mono-code text-[11px] text-zinc-400 truncate max-w-[260px]">
                          {rep.weakness}
                        </span>
                      )}
                    </div>

                    <h3 className="font-medium text-sm sm:text-base text-zinc-100 group-hover:text-rose-300 transition-colors">
                      {rep.title}
                    </h3>

                    {rep.summaryPreview && (
                      <p className="mt-1 text-xs text-zinc-400 line-clamp-1">
                        {rep.summaryPreview}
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
                    <span className="inline-flex items-center gap-1 text-zinc-400 group-hover:text-white">
                      <ShieldWarning size={13} className="hidden" />
                      <ArrowUpRight size={15} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {filteredReports.length > limit && (
          <div className="pt-4 border-t border-white/[0.06] flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setLimit((l) => l + 60)}
              className="rounded-full bg-white/[0.07] hover:bg-white/[0.12] px-5 py-2 text-xs text-zinc-100 cursor-pointer"
            >
              Muat +60 Laporan
            </button>
            <button
              type="button"
              onClick={() => setLimit(filteredReports.length)}
              className="rounded-full bg-[#F4F4F0] text-[#050505] px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Tampilkan Semua ({filteredReports.length.toLocaleString('id-ID')})
            </button>
          </div>
        )}
      </BezelCard>
    </section>
  );
}

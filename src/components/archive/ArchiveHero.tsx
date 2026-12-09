import {
  Books,
  Code,
  DownloadSimple,
  FileText,
  MagnifyingGlass,
  Shuffle,
  Table,
} from '@phosphor-icons/react';
import { ARCHIVE_CATEGORIES } from '../../lib/archiveApi';
import type { ArchiveCatalog, ArchiveCategory } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';

interface ArchiveHeroProps {
  catalog: ArchiveCatalog | null;
  selectedCategory: ArchiveCategory;
  searchQuery: string;
  onSelectCategory: (cat: ArchiveCategory) => void;
  onSearchChange: (q: string) => void;
  onOpenCommandSearch: () => void;
  onExploreTopics: () => void;
  onOpenRandomTopic: () => void;
}

export function ArchiveHero({
  catalog,
  selectedCategory,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onOpenCommandSearch,
  onExploreTopics,
  onOpenRandomTopic,
}: ArchiveHeroProps) {
  const topicCount = catalog?.topicCount ?? 64;
  const passageCount = catalog?.passageCount ?? 1123;
  const codeBlockCount = catalog?.codeBlockCount ?? 1218;
  const tableCount = catalog?.tableCount ?? 109;

  return (
    <section
      id="overview"
      className="relative pt-28 pb-16 md:pt-36 md:pb-22 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[820px] h-[460px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(225,29,72,0.14),rgba(56,189,248,0.05)_55%,transparent_75%)] blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-6 flex items-center gap-3.5">
            <img
              src="/logo-h-monogram.png"
              alt="HUNTERS H Monogram"
              className="h-10 w-10 sm:h-12 sm:w-12 object-contain brightness-125 saturate-115"
            />
            <span className="h-8 w-px bg-white/10" />
            <img
              src="/logo-hunters.webp"
              alt="HUNTERS by PhoenixCysec"
              className="h-10 sm:h-12 w-auto object-contain brightness-150 saturate-125 mix-blend-lighten"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mb-7">
            <Eyebrow tone="crimson">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              WRITE-UP &amp; KNOWLEDGE ARCHIVE
            </Eyebrow>
            <Eyebrow tone="emerald">
              {topicCount} MODUL · {passageCount.toLocaleString('id-ID')} WRITE-UP
            </Eyebrow>
            <Eyebrow>MIT OPEN COLLECTION</Eyebrow>
          </div>
        </Reveal>

        <Reveal delayMs={60}>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.4rem] font-medium tracking-[-0.03em] leading-[1.03] text-[#F4F4F0] max-w-5xl">
            Perpustakaan Kumpulan{' '}
            <span className="text-zinc-400">Write-Up &amp; Referensi Teknis.</span>
          </h1>
        </Reveal>

        <Reveal delayMs={120}>
          <p className="mt-6 max-w-3xl text-base sm:text-lg leading-relaxed text-zinc-400">
            Portal dokumentasi terpusat berisi{' '}
            <span className="text-zinc-100 font-medium">
              {passageCount.toLocaleString('id-ID')} pembahasan teknis
            </span>{' '}
            dalam{' '}
            <span className="text-zinc-100 font-medium">{topicCount} modul topik</span>{' '}
            lengkap dengan blok kode referensi, tabel metodologi, tautan sumber riset,
            serta dokumen Markdown siap unduh untuk pembelajaran dan pengujian resmi.
          </p>
        </Reveal>

        {/* Live Search & Filter Bar */}
        <Reveal delayMs={170}>
          <div className="mt-9 max-w-3xl">
            <div className="relative flex items-center rounded-2xl bg-[#0D0D12] ring-1 ring-white/[0.12] focus-within:ring-rose-500/50 shadow-[0_20px_50px_rgba(0,0,0,0.45)] transition-shadow">
              <MagnifyingGlass
                size={20}
                weight="bold"
                className="ml-4 sm:ml-5 text-zinc-400 shrink-0"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Filter cepat modul atau kata kunci write-up (mis. GraphQL, OAuth, JWT, Cache, Methodology)..."
                className="w-full bg-transparent px-3.5 py-4 text-sm sm:text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="mr-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] px-3 py-1 font-mono-code text-[11px] text-zinc-300 cursor-pointer"
                >
                  Reset
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenCommandSearch}
                  className="hidden sm:inline-flex items-center gap-1.5 mr-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] ring-1 ring-white/[0.1] px-3 py-1.5 font-mono-code text-[11px] text-zinc-300 shrink-0 cursor-pointer"
                >
                  <span>Pencarian Global</span>
                  <kbd className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-zinc-400">
                    Ctrl+K
                  </kbd>
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {ARCHIVE_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-[#F4F4F0] text-[#050505] font-semibold shadow-sm'
                        : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:bg-white/[0.08] hover:text-zinc-100'
                    }`}
                  >
                    {cat === 'All' ? 'Semua Kategori' : cat}
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <Reveal delayMs={210}>
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <IslandButton variant="primary" onClick={onExploreTopics}>
              Jelajahi 64 Modul WU
            </IslandButton>
            <IslandButton
              variant="secondary"
              onClick={onOpenRandomTopic}
              icon={<Shuffle size={15} weight="regular" />}
            >
              Baca Modul Acak
            </IslandButton>
            <a
              href="/archive/archive-export.csv"
              download="hunters-writeup-archive.csv"
              className="inline-flex items-center gap-2 rounded-full bg-transparent text-zinc-300 ring-1 ring-white/[0.1] hover:text-white hover:bg-white/[0.05] px-5 py-2.5 text-sm font-medium transition-colors"
            >
              <DownloadSimple size={16} weight="regular" />
              <span>Unduh Dataset (.csv)</span>
            </a>
          </div>
        </Reveal>

        {/* Archive Telemetry Strip */}
        <Reveal delayMs={260}>
          <BezelCard className="mt-14" innerClassName="p-5 sm:p-7">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              <div className="flex flex-col justify-between gap-1.5">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  Modul Topik
                </span>
                <div className="flex items-center gap-2.5">
                  <Books size={20} weight="light" className="text-rose-400" />
                  <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                    {topicCount}
                  </p>
                </div>
                <span className="font-mono-code text-xs text-zinc-500">
                  Dokumen Markdown penuh per topik
                </span>
              </div>

              <div className="flex flex-col justify-between gap-1.5 lg:border-l lg:border-white/[0.06] lg:pl-8">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  Total Bab Write-Up
                </span>
                <div className="flex items-center gap-2.5">
                  <FileText size={20} weight="light" className="text-sky-400" />
                  <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                    {passageCount.toLocaleString('id-ID')}
                  </p>
                </div>
                <span className="font-mono-code text-xs text-zinc-500">
                  Terindeks untuk pencarian instan
                </span>
              </div>

              <div className="flex flex-col justify-between gap-1.5 lg:border-l lg:border-white/[0.06] lg:pl-8">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  Blok Kode &amp; Snippet
                </span>
                <div className="flex items-center gap-2.5">
                  <Code size={20} weight="light" className="text-emerald-400" />
                  <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                    {codeBlockCount.toLocaleString('id-ID')}
                  </p>
                </div>
                <span className="font-mono-code text-xs text-zinc-500">
                  Siap salin 1-klik di setiap bab
                </span>
              </div>

              <div className="flex flex-col justify-between gap-1.5 lg:border-l lg:border-white/[0.06] lg:pl-8">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  Tabel Referensi
                </span>
                <div className="flex items-center gap-2.5">
                  <Table size={20} weight="light" className="text-amber-300" />
                  <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                    {tableCount.toLocaleString('id-ID')}
                  </p>
                </div>
                <span className="font-mono-code text-xs text-zinc-500">
                  Matriks perbandingan &amp; parameter
                </span>
              </div>
            </div>
          </BezelCard>
        </Reveal>
      </div>
    </section>
  );
}

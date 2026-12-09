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
      className="relative pt-28 pb-12 md:pt-32 md:pb-16 overflow-hidden"
    >
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Eyebrow tone="crimson">PAYLOADS &amp; TECHNIQUES ARCHIVE</Eyebrow>
                <Eyebrow tone="emerald">
                  {topicCount} MODUL · {passageCount.toLocaleString('id-ID')} BAB WRITE-UP
                </Eyebrow>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.06] text-metallic">
                64 Modul Payloads &amp; Referensi Teknis
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Kumpulan {passageCount.toLocaleString('id-ID')} bab teknik pengujian
                keamanan, {codeBlockCount.toLocaleString('id-ID')} blok kode siap salin,
                dan {tableCount} tabel referensi terstruktur beserta dokumen Markdown.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <IslandButton variant="primary" size="sm" onClick={onExploreTopics}>
                Jelajahi Modul
              </IslandButton>
              <IslandButton
                variant="secondary"
                size="sm"
                onClick={onOpenRandomTopic}
                icon={<Shuffle size={14} weight="light" />}
              >
                Acak
              </IslandButton>
            </div>
          </div>
        </Reveal>

        <Reveal delayMs={70}>
          <BezelCard innerClassName="p-4 sm:p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <MagnifyingGlass
                  size={18}
                  weight="light"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-rose-400"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Filter modul atau kata kunci teknik (mis. IDOR, OAuth, SSRF, GraphQL, JWT)..."
                  className="w-full rounded-full bg-white/[0.035] ring-1 ring-white/[0.1] focus:ring-rose-500/45 pl-10 pr-24 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] px-3 py-1 font-mono-code text-[11px] text-zinc-300 cursor-pointer"
                  >
                    Reset
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenCommandSearch}
                    className="hidden sm:inline-flex items-center gap-1.5 absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/[0.06] hover:bg-white/[0.11] ring-1 ring-white/[0.1] px-3 py-1 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
                  >
                    <span>Spotlight</span>
                    <kbd className="rounded bg-black/60 px-1.5 py-0.2 text-[10px] text-zinc-400">
                      Ctrl+K
                    </kbd>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {[
                  { href: '/archive/writeups-full.json', dl: 'hunters-payloads-full.json', label: '.JSON' },
                  { href: '/archive/writeups-full.jsonl', dl: 'hunters-payloads-full.jsonl', label: '.JSONL' },
                  { href: '/archive/archive-export.csv', dl: 'hunters-payloads-full.csv', label: '.CSV' },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    download={item.dl}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.045] hover:bg-white/[0.1] ring-1 ring-white/[0.09] px-3.5 py-2 font-mono-code text-[11px] text-zinc-200 transition-colors"
                  >
                    <DownloadSimple size={13} weight="light" />
                    <span>{item.label}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/[0.06]">
              <div className="flex flex-wrap items-center gap-1.5">
                {ARCHIVE_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => onSelectCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                        active
                          ? 'bg-[#F4F4F0] text-[#050505] font-semibold shadow-sm'
                          : 'bg-white/[0.035] text-zinc-400 ring-1 ring-white/[0.08] hover:bg-white/[0.08] hover:text-zinc-100'
                      }`}
                    >
                      {cat === 'All' ? 'Semua Kategori' : cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-4 font-mono-code text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Books size={14} weight="light" className="text-rose-400" />
                  {topicCount} Modul
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText size={14} weight="light" className="text-sky-400" />
                  {passageCount.toLocaleString('id-ID')} Bab
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Code size={14} weight="light" className="text-emerald-400" />
                  {codeBlockCount.toLocaleString('id-ID')} Kode
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Table size={14} weight="light" className="text-amber-300" />
                  {tableCount} Tabel
                </span>
              </div>
            </div>
          </BezelCard>
        </Reveal>
      </div>
    </section>
  );
}

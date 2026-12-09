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
    <section id="overview" className="pt-8 pb-8 mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-800/90">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Eyebrow tone="crimson">Payloads &amp; Techniques</Eyebrow>
            <Eyebrow tone="emerald">
              {topicCount} Modul · {passageCount.toLocaleString('id-ID')} Bab
            </Eyebrow>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
            64 Modul Payloads &amp; Referensi Teknis
          </h1>
          <p className="text-sm text-zinc-400">
            Kumpulan {passageCount.toLocaleString('id-ID')} bab teknik pengujian keamanan,{' '}
            {codeBlockCount.toLocaleString('id-ID')} blok kode siap salin, dan {tableCount}{' '}
            tabel referensi beserta dokumen Markdown.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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

      <BezelCard innerClassName="p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={15}
              weight="light"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter modul atau kata kunci teknik (mis. IDOR, OAuth, SSRF, GraphQL, JWT)..."
              className="w-full rounded-md border border-zinc-800 bg-[#09090B] focus:border-zinc-600 pl-9 pr-24 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 font-mono-code text-[11px] text-zinc-300 cursor-pointer"
              >
                Reset
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCommandSearch}
                className="hidden sm:inline-flex items-center gap-1.5 absolute right-2 top-1/2 -translate-y-1/2 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono-code text-[11px] text-zinc-300 cursor-pointer"
              >
                <span>Cari Global</span>
                <kbd className="text-[10px] text-zinc-500">Ctrl+K</kbd>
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
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#09090B] hover:bg-zinc-900 px-3 py-2 font-mono-code text-[11px] text-zinc-300 transition-colors"
              >
                <DownloadSimple size={13} weight="light" />
                <span>{item.label}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {ARCHIVE_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className={`rounded-md px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                    active
                      ? 'border-zinc-500 bg-zinc-800 text-zinc-100 font-medium'
                      : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cat === 'All' ? 'Semua Kategori' : cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono-code text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Books size={13} weight="light" />
              {topicCount} Modul
            </span>
            <span className="inline-flex items-center gap-1">
              <FileText size={13} weight="light" />
              {passageCount.toLocaleString('id-ID')} Bab
            </span>
            <span className="inline-flex items-center gap-1">
              <Code size={13} weight="light" />
              {codeBlockCount.toLocaleString('id-ID')} Kode
            </span>
            <span className="inline-flex items-center gap-1">
              <Table size={13} weight="light" />
              {tableCount} Tabel
            </span>
          </div>
        </div>
      </BezelCard>
    </section>
  );
}

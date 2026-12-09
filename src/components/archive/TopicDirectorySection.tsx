import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkSimple,
  Code,
  DownloadSimple,
  FileText,
  LinkSimple,
  SortAscending,
  Table,
} from '@phosphor-icons/react';
import { ARCHIVE_CATEGORIES } from '../../lib/archiveApi';
import type { ArchiveCategory, ArchiveTopicSummary } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';

type SortMode = 'passages' | 'alpha' | 'code';

interface TopicDirectorySectionProps {
  topics: ArchiveTopicSummary[];
  selectedCategory: ArchiveCategory;
  searchQuery: string;
  bookmarkedTopicSlugs: Set<string>;
  onSelectCategory: (cat: ArchiveCategory) => void;
  onOpenTopic: (slug: string, passageNumber?: number) => void;
  onToggleTopicBookmark: (topic: ArchiveTopicSummary) => void;
}

const CATEGORY_BADGE_STYLES: Record<Exclude<ArchiveCategory, 'All'>, string> = {
  'Injection & Parsing': 'bg-rose-500/10 text-rose-300 ring-rose-500/25',
  'Client-Side & Browser': 'bg-sky-500/10 text-sky-300 ring-sky-500/25',
  'Auth & Access Logic': 'bg-amber-500/10 text-amber-300 ring-amber-500/25',
  'Network & Infrastructure': 'bg-violet-500/10 text-violet-300 ring-violet-500/25',
  'Runtime & File Handling': 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/25',
  'Methodology & Reference': 'bg-zinc-500/15 text-zinc-200 ring-white/15',
};

export function TopicDirectorySection({
  topics,
  selectedCategory,
  searchQuery,
  bookmarkedTopicSlugs,
  onSelectCategory,
  onOpenTopic,
  onToggleTopicBookmark,
}: TopicDirectorySectionProps) {
  const [sortMode, setSortMode] = useState<SortMode>('passages');
  const [expandedTopicSlugs, setExpandedTopicSlugs] = useState<Set<string>>(new Set());

  const toggleExpandChapters = (slug: string) => {
    setExpandedTopicSlugs((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: topics.length };
    for (const t of topics) {
      counts[t.category] = (counts[t.category] ?? 0) + 1;
    }
    return counts;
  }, [topics]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topics
      .filter((t) => {
        if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
        if (!q) return true;
        const hay = `${t.topic} ${t.category} ${t.preview} ${t.allTitles.join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (sortMode === 'passages') {
          return b.passageCount - a.passageCount || a.topic.localeCompare(b.topic);
        }
        if (sortMode === 'code') {
          return b.codeBlockCount - a.codeBlockCount || a.topic.localeCompare(b.topic);
        }
        return a.topic.localeCompare(b.topic);
      });
  }, [topics, selectedCategory, searchQuery, sortMode]);

  return (
    <section id="topics" className="py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <Eyebrow tone="crimson" className="mb-3">
              01 // KATALOG LENGKAP 64 MODUL WRITE-UP
            </Eyebrow>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F4F4F0]">
              Direktori Semua Topik &amp; Sub-Bab
            </h2>
            <p className="mt-2 text-sm sm:text-base text-zinc-400 max-w-2xl">
              Seluruh 64 modul topik beserta daftar lengkap bab di dalamnya. Klik judul modul
              atau nomor bab mana pun untuk langsung membuka pembahasannya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono-code text-xs text-zinc-500 mr-1">
              <SortAscending size={15} />
              Urutkan:
            </span>
            {(
              [
                { id: 'passages', label: 'Terbanyak WU' },
                { id: 'code', label: 'Terbanyak Kode' },
                { id: 'alpha', label: 'A – Z' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortMode(opt.id)}
                className={`rounded-full px-3.5 py-1.5 font-mono-code text-xs transition-colors cursor-pointer ${
                  sortMode === opt.id
                    ? 'bg-white/[0.14] text-white ring-1 ring-white/[0.22]'
                    : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Summary Tabs */}
        <div className="mb-8 flex flex-wrap gap-2">
          {ARCHIVE_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            const count = categoryCounts[cat] ?? 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40 font-medium'
                    : 'bg-white/[0.03] text-zinc-400 ring-1 ring-white/[0.07] hover:bg-white/[0.07] hover:text-zinc-200'
                }`}
              >
                <span>{cat === 'All' ? 'Semua Modul' : cat}</span>
                <span className="rounded-full bg-black/40 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {filteredTopics.length === 0 ? (
          <BezelCard innerClassName="p-10 text-center">
            <p className="font-display text-xl text-zinc-200">
              Tidak ada modul topik yang cocok dengan filter saat ini.
            </p>
            <p className="mt-2 text-sm text-zinc-500">
              Coba hapus kata kunci filter atau gunakan Pencarian Global (Ctrl+K) untuk mencari isi bab write-up.
            </p>
          </BezelCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredTopics.map((item) => {
              const isSaved = bookmarkedTopicSlugs.has(item.slug);
              const isExpanded = expandedTopicSlugs.has(item.slug);
              const badgeStyle = CATEGORY_BADGE_STYLES[item.category];
              const displayedTitles = isExpanded
                ? item.allTitles
                : item.allTitles.slice(0, 4);

              return (
                <BezelCard
                  key={item.slug}
                  as="article"
                  className="h-full"
                  innerClassName="p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono-code text-[10px] uppercase tracking-wider ring-1 ${badgeStyle}`}
                      >
                        {item.category}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.markdownPath && (
                          <a
                            href={item.markdownPath}
                            download={`${item.slug}.md`}
                            onClick={(e) => e.stopPropagation()}
                            title={`Unduh ${item.topic}.md`}
                            className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-white/[0.1] ring-1 ring-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition-colors"
                          >
                            <DownloadSimple size={14} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleTopicBookmark(item)}
                          title={isSaved ? 'Hapus dari tersimpan' : 'Simpan modul ini'}
                          className={`w-8 h-8 rounded-full ring-1 flex items-center justify-center transition-colors cursor-pointer ${
                            isSaved
                              ? 'bg-rose-500/20 text-rose-300 ring-rose-500/40'
                              : 'bg-white/[0.04] hover:bg-white/[0.1] text-zinc-400 hover:text-zinc-100 ring-white/[0.08]'
                          }`}
                        >
                          <BookmarkSimple size={14} weight={isSaved ? 'fill' : 'regular'} />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenTopic(item.slug)}
                      className="text-left group/title w-full cursor-pointer"
                    >
                      <h3 className="font-display text-xl sm:text-2xl font-medium tracking-tight text-zinc-100 group-hover/title:text-rose-300 transition-colors">
                        {item.topic}
                      </h3>
                    </button>

                    {item.preview && (
                      <p className="mt-2.5 text-xs sm:text-sm text-zinc-400 line-clamp-2 leading-relaxed">
                        {item.preview}
                      </p>
                    )}

                    {item.allTitles.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {displayedTitles.map((sub, idx) => (
                          <button
                            key={`${item.slug}-sub-${idx}`}
                            type="button"
                            onClick={() => onOpenTopic(item.slug, idx + 1)}
                            className="max-w-full truncate rounded-lg bg-white/[0.035] hover:bg-white/[0.08] ring-1 ring-white/[0.07] px-2.5 py-1 font-mono-code text-[11px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                            title={`Buka bab #${idx + 1}: ${sub}`}
                          >
                            #{idx + 1} {sub}
                          </button>
                        ))}
                        {item.allTitles.length > 4 && (
                          <button
                            type="button"
                            onClick={() => toggleExpandChapters(item.slug)}
                            className="rounded-lg bg-rose-500/10 hover:bg-rose-500/20 ring-1 ring-rose-500/25 px-2.5 py-1 font-mono-code text-[11px] text-rose-300 transition-colors cursor-pointer"
                          >
                            {isExpanded
                              ? 'Ringkas daftar bab'
                              : `+${item.allTitles.length - 4} bab lainnya (Lihat semua)`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 font-mono-code text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1" title="Jumlah Bab Write-Up">
                        <FileText size={13} className="text-sky-400" />
                        {item.passageCount} WU
                      </span>
                      <span className="inline-flex items-center gap-1" title="Blok Kode">
                        <Code size={13} className="text-emerald-400" />
                        {item.codeBlockCount}
                      </span>
                      {item.tableCount > 0 && (
                        <span className="inline-flex items-center gap-1" title="Tabel">
                          <Table size={13} className="text-amber-300" />
                          {item.tableCount}
                        </span>
                      )}
                      {item.referenceCount > 0 && (
                        <span className="inline-flex items-center gap-1" title="Tautan Referensi">
                          <LinkSimple size={13} className="text-zinc-500" />
                          {item.referenceCount}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenTopic(item.slug)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F0] hover:bg-white text-[#050505] pl-3.5 pr-2.5 py-1.5 text-xs font-semibold transition-transform active:scale-[0.98] cursor-pointer shrink-0"
                    >
                      <span>Baca WU</span>
                      <ArrowUpRight size={14} weight="bold" />
                    </button>
                  </div>
                </BezelCard>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowElbowDownLeft,
  Books,
  Code,
  FileText,
  MagnifyingGlass,
  X,
} from '@phosphor-icons/react';
import type { ArchiveSearchEntry, ArchiveTopicSummary } from '../../types/archive';

interface CommandSearchModalProps {
  open: boolean;
  topics: ArchiveTopicSummary[];
  entries: ArchiveSearchEntry[];
  onClose: () => void;
  onSelectResult: (topicSlug: string, passageNumber?: number) => void;
}

interface SearchHit {
  key: string;
  kind: 'topic' | 'passage';
  topicSlug: string;
  topic: string;
  title: string;
  subtitle: string;
  passageNumber?: number;
  codeCount: number;
}

export function CommandSearchModal({
  open,
  topics,
  entries,
  onClose,
  onSelectResult,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return topics.slice(0, 16).map((t) => ({
        key: `topic-${t.slug}`,
        kind: 'topic',
        topicSlug: t.slug,
        topic: t.topic,
        title: t.topic,
        subtitle: `${t.category} · ${t.passageCount} bab write-up`,
        codeCount: t.codeBlockCount,
      }));
    }

    const topicMatches: SearchHit[] = topics
      .filter((t) => `${t.topic} ${t.category} ${t.allTitles.join(' ')}`.toLowerCase().includes(q))
      .slice(0, 8)
      .map((t) => ({
        key: `topic-${t.slug}`,
        kind: 'topic',
        topicSlug: t.slug,
        topic: t.topic,
        title: t.topic,
        subtitle: `Modul Topik · ${t.passageCount} bab write-up`,
        codeCount: t.codeBlockCount,
      }));

    const passageMatches: SearchHit[] = [];
    for (const e of entries) {
      if (passageMatches.length >= 35) break;
      const hay = `${e.title} ${e.topic} ${e.preview} ${e.codePreview}`.toLowerCase();
      if (hay.includes(q)) {
        passageMatches.push({
          key: `p-${e.id}`,
          kind: 'passage',
          topicSlug: e.topicSlug,
          topic: e.topic,
          title: e.title,
          subtitle: `${e.topic} · Bab #${e.passageNumber}${e.preview ? ` — ${e.preview}` : ''}`,
          passageNumber: e.passageNumber,
          codeCount: e.codeCount,
        });
      }
    }

    return [...topicMatches, ...passageMatches];
  }, [query, topics, entries]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (hits.length > 0 ? (i + 1) % hits.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (hits.length > 0 ? (i - 1 + hits.length) % hits.length : 0));
      } else if (e.key === 'Enter' && hits[activeIndex]) {
        e.preventDefault();
        const picked = hits[activeIndex];
        onSelectResult(picked.topicSlug, picked.passageNumber);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, hits, activeIndex, onClose, onSelectResult]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Cepat Write-Up"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-[#0D0D12] ring-1 ring-white/[0.14] shadow-[0_30px_90px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 sm:px-5 py-4 border-b border-white/[0.08]">
          <MagnifyingGlass size={20} weight="bold" className="text-rose-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik judul modul, bab write-up, sintaks kode, atau protokol..."
            className="w-full bg-transparent text-sm sm:text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {hits.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-400">
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;.
            </div>
          ) : (
            hits.map((hit, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={hit.key}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelectResult(hit.topicSlug, hit.passageNumber);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors cursor-pointer ${
                    selected ? 'bg-white/[0.09] text-white' : 'text-zinc-300 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ring-1 ${
                        hit.kind === 'topic'
                          ? 'bg-rose-500/15 text-rose-300 ring-rose-500/30'
                          : 'bg-sky-500/12 text-sky-300 ring-sky-500/25'
                      }`}
                    >
                      {hit.kind === 'topic' ? <Books size={16} /> : <FileText size={16} />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-100 truncate">{hit.title}</p>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">{hit.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {hit.codeCount > 0 && (
                      <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-emerald-500/10 text-emerald-300 px-2 py-0.5 font-mono-code text-[10px]">
                        <Code size={11} />
                        {hit.codeCount}
                      </span>
                    )}
                    <ArrowElbowDownLeft
                      size={14}
                      className={selected ? 'text-rose-300' : 'text-zinc-600'}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-black/40 border-t border-white/[0.06] flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
          <span>↑↓ Navigasi · Enter Buka · Esc Tutup</span>
          <span>{entries.length.toLocaleString('id-ID')} Bab Terindeks</span>
        </div>
      </div>
    </div>
  );
}

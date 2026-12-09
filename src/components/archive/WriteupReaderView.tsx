import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  BookmarkSimple,
  CaretRight,
  Check,
  Code,
  Copy,
  DownloadSimple,
  FileMd,
  FileText,
  LinkSimple,
  ListBullets,
  MagnifyingGlass,
  Table,
} from '@phosphor-icons/react';
import { loadTopicMarkdown } from '../../lib/archiveApi';
import type {
  ArchivePassage,
  ArchiveTopicDetail,
  ArchiveTopicSummary,
} from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';

interface WriteupReaderViewProps {
  topic: ArchiveTopicDetail | null;
  loading: boolean;
  error: string | null;
  allTopics: ArchiveTopicSummary[];
  targetPassageNumber: number | null;
  bookmarkedIds: Set<string>;
  onBackToCatalog: () => void;
  onSelectTopic: (slug: string, passageNumber?: number) => void;
  onToggleTopicBookmark: (topic: ArchiveTopicSummary) => void;
  onTogglePassageBookmark: (passage: ArchivePassage) => void;
  onNotify: (message: string) => void;
}

function CopyCodeButton({
  content,
  label = 'Salin',
  onCopied,
}: {
  content: string;
  label?: string;
  onCopied?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono-code text-[11px] ring-1 transition-colors cursor-pointer ${
        copied
          ? 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/40'
          : 'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white ring-white/[0.1]'
      }`}
    >
      {copied ? <Check size={13} weight="bold" /> : <Copy size={13} />}
      <span>{copied ? 'Tersalin' : label}</span>
    </button>
  );
}

function renderFormattedText(rawText: string) {
  const blocks = rawText
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) return null;

  return (
    <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-zinc-300">
      {blocks.map((block, idx) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const isBulletList =
          lines.length > 1 && lines.every((l) => /^[-*•]\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1.5 text-zinc-300">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{line.replace(/^[-*•]\s+/, '')}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-line break-words">
            {block}
          </p>
        );
      })}
    </div>
  );
}

export function WriteupReaderView({
  topic,
  loading,
  error,
  allTopics,
  targetPassageNumber,
  bookmarkedIds,
  onBackToCatalog,
  onSelectTopic,
  onToggleTopicBookmark,
  onTogglePassageBookmark,
  onNotify,
}: WriteupReaderViewProps) {
  const [chapterFilter, setChapterFilter] = useState('');
  const [viewMode, setViewMode] = useState<'structured' | 'markdown'>('structured');
  const [rawMarkdown, setRawMarkdown] = useState<string | null>(null);
  const [mdLoading, setMdLoading] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [activePassageNum, setActivePassageNum] = useState<number>(1);

  useEffect(() => {
    setChapterFilter('');
    setViewMode('structured');
    setRawMarkdown(null);
    setActivePassageNum(targetPassageNumber ?? 1);
  }, [topic?.slug, targetPassageNumber]);

  useEffect(() => {
    if (!topic || !targetPassageNumber || viewMode !== 'structured') return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`passage-${targetPassageNumber}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [topic, targetPassageNumber, viewMode]);

  useEffect(() => {
    if (viewMode !== 'markdown' || !topic || rawMarkdown !== null) return;
    let cancelled = false;
    setMdLoading(true);
    loadTopicMarkdown(topic.slug)
      .then((txt) => {
        if (!cancelled) setRawMarkdown(txt);
      })
      .catch(() => {
        if (!cancelled) setRawMarkdown('Dokumen Markdown mentah tidak ditemukan.');
      })
      .finally(() => {
        if (!cancelled) setMdLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [viewMode, topic, rawMarkdown]);

  const filteredPassages = useMemo(() => {
    if (!topic) return [];
    const q = chapterFilter.trim().toLowerCase();
    if (!q) return topic.passages;
    return topic.passages.filter((p) => {
      const hay = `${p.title} ${p.text} ${p.codeBlocks.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [topic, chapterFilter]);

  const { prevTopic, nextTopic } = useMemo(() => {
    if (!topic || allTopics.length === 0) {
      return { prevTopic: null, nextTopic: null };
    }
    const idx = allTopics.findIndex((t) => t.slug === topic.slug);
    return {
      prevTopic: idx > 0 ? allTopics[idx - 1] : null,
      nextTopic: idx >= 0 && idx < allTopics.length - 1 ? allTopics[idx + 1] : null,
    };
  }, [topic, allTopics]);

  const scrollToPassage = (num: number) => {
    setActivePassageNum(num);
    setMobileTocOpen(false);
    if (viewMode !== 'structured') {
      setViewMode('structured');
    }
    window.history.replaceState(null, '', `/wu/${topic?.slug}#p-${num}`);
    window.setTimeout(() => {
      const el = document.getElementById(`passage-${num}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const copyPassageLink = async (num: number) => {
    if (!topic) return;
    const url = `${window.location.origin}/wu/${topic.slug}#p-${num}`;
    try {
      await navigator.clipboard.writeText(url);
      onNotify(`Tautan Bab #${num} disalin ke clipboard`);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="pt-32 pb-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <BezelCard innerClassName="p-14 text-center">
          <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-rose-400 animate-pulse">
            MEMUAT MODUL WRITE-UP...
          </p>
        </BezelCard>
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className="pt-32 pb-24 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <BezelCard innerClassName="p-10 text-center space-y-4">
          <p className="font-display text-2xl text-zinc-100">
            {error ?? 'Modul Write-Up tidak ditemukan'}
          </p>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 rounded-full bg-[#F4F4F0] text-[#050505] px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Kembali ke Katalog Write-Up</span>
          </button>
        </BezelCard>
      </div>
    );
  }

  const isTopicBookmarked = bookmarkedIds.has(`topic:${topic.slug}`);

  return (
    <div className="pt-26 pb-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Top Breadcrumb & Quick Switcher */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-3.5 py-1.5 text-zinc-200 transition-colors cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Semua Modul</span>
          </button>
          <CaretRight size={12} className="text-zinc-600" />
          <span className="font-mono-code text-[11px] text-zinc-400">{topic.category}</span>
          <CaretRight size={12} className="text-zinc-600" />
          <span className="font-mono-code text-[11px] text-rose-300 font-medium">
            {topic.topic}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="topic-switcher" className="sr-only">
            Pindah Modul Write-Up
          </label>
          <select
            id="topic-switcher"
            value={topic.slug}
            onChange={(e) => onSelectTopic(e.target.value)}
            className="rounded-xl bg-[#0D0D12] ring-1 ring-white/[0.12] px-3 py-1.5 font-mono-code text-xs text-zinc-200 focus:outline-none focus:ring-rose-500/50 cursor-pointer"
          >
            {allTopics.map((t) => (
              <option key={t.slug} value={t.slug} className="bg-[#0D0D12] text-zinc-100">
                {t.topic} ({t.passageCount} WU)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Topic Header Banner */}
      <BezelCard className="mb-8" innerClassName="p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <Eyebrow tone="crimson">{topic.category}</Eyebrow>
              <Eyebrow>{topic.passageCount} BAB WRITE-UP</Eyebrow>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F4F4F0]">
              {topic.topic}
            </h1>
            {topic.preview && (
              <p className="mt-3 text-sm sm:text-base text-zinc-400 leading-relaxed">
                {topic.preview}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-4 font-mono-code text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <FileText size={15} className="text-sky-400" />
                {topic.passageCount} Bab Pembahasan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Code size={15} className="text-emerald-400" />
                {topic.codeBlockCount} Blok Kode
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Table size={15} className="text-amber-300" />
                {topic.tableCount} Tabel
              </span>
              <span className="inline-flex items-center gap-1.5">
                <LinkSimple size={15} className="text-zinc-400" />
                {topic.referenceCount} Tautan Sumber
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex rounded-full bg-white/[0.04] ring-1 ring-white/[0.1] p-1">
              <button
                type="button"
                onClick={() => setViewMode('structured')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'structured'
                    ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <ListBullets size={14} />
                <span>Reader WU</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('markdown')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'markdown'
                    ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <FileMd size={14} />
                <span>Markdown</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleTopicBookmark(topic)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium ring-1 transition-colors cursor-pointer ${
                isTopicBookmarked
                  ? 'bg-rose-500/20 text-rose-200 ring-rose-500/40'
                  : 'bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 ring-white/[0.1]'
              }`}
            >
              <BookmarkSimple size={14} weight={isTopicBookmarked ? 'fill' : 'regular'} />
              <span>{isTopicBookmarked ? 'Tersimpan' : 'Simpan Modul'}</span>
            </button>

            {topic.markdownPath && (
              <a
                href={topic.markdownPath}
                download={`${topic.slug}.md`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors"
              >
                <DownloadSimple size={14} />
                <span>Unduh .md</span>
              </a>
            )}

            {topic.sourceUrl && (
              <a
                href={topic.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] ring-1 ring-white/[0.08] px-3.5 py-2 text-xs text-zinc-300 transition-colors"
                title="Buka URL Sumber Asli"
              >
                <span>Sumber</span>
                <ArrowSquareOut size={14} />
              </a>
            )}
          </div>
        </div>
      </BezelCard>

      {/* Mobile ToC Toggle */}
      <div className="lg:hidden mb-5">
        <button
          type="button"
          onClick={() => setMobileTocOpen((v) => !v)}
          className="w-full flex items-center justify-between rounded-2xl bg-[#0D0D12] ring-1 ring-white/[0.12] px-4 py-3 text-xs font-medium text-zinc-200 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <ListBullets size={16} className="text-rose-400" />
            Daftar Isi Bab ({topic.passages.length} Bab Write-Up)
          </span>
          <span className="font-mono-code text-[11px] text-zinc-400">
            {mobileTocOpen ? 'Tutup' : 'Buka'}
          </span>
        </button>

        {mobileTocOpen && (
          <div className="mt-2 rounded-2xl bg-[#0D0D12] ring-1 ring-white/[0.12] p-3 max-h-80 overflow-y-auto space-y-1">
            {topic.passages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => scrollToPassage(p.passageNumber)}
                className="w-full text-left rounded-xl px-3 py-2 text-xs text-zinc-300 hover:bg-white/[0.07] hover:text-white flex items-center gap-2 cursor-pointer"
              >
                <span className="font-mono-code text-[10px] text-zinc-500 shrink-0">
                  #{String(p.passageNumber).padStart(2, '0')}
                </span>
                <span className="truncate">{p.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main 2-Column Reader Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Sticky Left Sidebar ToC */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24">
          <BezelCard innerClassName="p-4">
            <div className="mb-3">
              <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2.5">
                DAFTAR ISI MODUL ({filteredPassages.length}/{topic.passages.length})
              </p>
              <div className="relative">
                <MagnifyingGlass
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  type="search"
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(e.target.value)}
                  placeholder="Filter bab di modul ini..."
                  className="w-full rounded-xl bg-white/[0.04] ring-1 ring-white/[0.08] focus:ring-rose-500/40 pl-8.5 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-[calc(100vh-15rem)] overflow-y-auto pr-1 space-y-0.5">
              {filteredPassages.map((p) => {
                const isActive = activePassageNum === p.passageNumber;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => scrollToPassage(p.passageNumber)}
                    className={`w-full text-left rounded-xl px-2.5 py-2 text-xs transition-colors flex items-start gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-rose-500/15 text-rose-200 ring-1 ring-rose-500/30 font-medium'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="font-mono-code text-[10px] text-zinc-500 mt-0.5 shrink-0">
                      {String(p.passageNumber).padStart(2, '0')}
                    </span>
                    <span className="line-clamp-2 leading-snug">{p.title}</span>
                  </button>
                );
              })}
            </div>
          </BezelCard>
        </aside>

        {/* Main Write-Up Stream */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6 min-w-0">
          {viewMode === 'markdown' ? (
            <BezelCard innerClassName="p-5 sm:p-7">
              <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <FileMd size={18} className="text-rose-400" />
                  <span className="font-mono-code text-xs text-zinc-200">
                    {topic.slug}.md
                  </span>
                </div>
                {rawMarkdown && (
                  <CopyCodeButton
                    content={rawMarkdown}
                    label="Salin Seluruh Markdown"
                    onCopied={() => onNotify('Seluruh dokumen Markdown disalin')}
                  />
                )}
              </div>
              {mdLoading ? (
                <p className="py-12 text-center font-mono-code text-xs text-zinc-400">
                  Memuat dokumen Markdown...
                </p>
              ) : (
                <pre className="overflow-x-auto font-mono-code text-xs sm:text-[13px] leading-relaxed text-zinc-200 whitespace-pre-wrap break-words">
                  {rawMarkdown}
                </pre>
              )}
            </BezelCard>
          ) : filteredPassages.length === 0 ? (
            <BezelCard innerClassName="p-10 text-center">
              <p className="text-sm text-zinc-300">
                Tidak ada bab di modul ini yang cocok dengan filter &ldquo;{chapterFilter}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setChapterFilter('')}
                className="mt-3 rounded-full bg-white/[0.08] px-4 py-1.5 font-mono-code text-xs text-zinc-200 cursor-pointer"
              >
                Tampilkan Semua Bab
              </button>
            </BezelCard>
          ) : (
            filteredPassages.map((passage) => {
              const titleSegments = passage.title
                .split('>')
                .map((s) => s.trim())
                .filter(Boolean);
              const mainHeading =
                titleSegments[titleSegments.length - 1] || passage.title;
              const parentCrumbs = titleSegments.slice(0, -1);
              const isPassageSaved = bookmarkedIds.has(`passage:${passage.id}`);

              return (
                <div
                  key={passage.id}
                  id={`passage-${passage.passageNumber}`}
                  className="scroll-mt-24"
                >
                  <BezelCard as="article" innerClassName="p-5 sm:p-7 space-y-5">
                    {/* Chapter Top Bar */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/[0.07]">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30 px-2 py-0.5 font-mono-code text-[11px] font-semibold">
                            WU #{String(passage.passageNumber).padStart(2, '0')}
                          </span>
                          {parentCrumbs.map((crumb, cIdx) => (
                            <span
                              key={cIdx}
                              className="inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-400"
                            >
                              <span>{crumb}</span>
                              <CaretRight size={11} className="text-zinc-600" />
                            </span>
                          ))}
                        </div>
                        <h2 className="font-display text-xl sm:text-2xl font-medium tracking-tight text-[#F4F4F0]">
                          {mainHeading}
                        </h2>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => copyPassageLink(passage.passageNumber)}
                          title="Salin tautan bab ini"
                          className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-white/[0.1] ring-1 ring-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
                        >
                          <LinkSimple size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePassageBookmark(passage)}
                          title={isPassageSaved ? 'Hapus bookmark bab' : 'Simpan bab ini'}
                          className={`w-8 h-8 rounded-full ring-1 flex items-center justify-center transition-colors cursor-pointer ${
                            isPassageSaved
                              ? 'bg-rose-500/20 text-rose-300 ring-rose-500/40'
                              : 'bg-white/[0.04] hover:bg-white/[0.1] text-zinc-400 hover:text-zinc-100 ring-white/[0.08]'
                          }`}
                        >
                          <BookmarkSimple
                            size={14}
                            weight={isPassageSaved ? 'fill' : 'regular'}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Prose Text */}
                    {passage.text && renderFormattedText(passage.text)}

                    {/* Reference Tables */}
                    {passage.tables.length > 0 && (
                      <div className="space-y-4">
                        {passage.tables.map((tbl, tIdx) => {
                          if (!tbl || tbl.length === 0) return null;
                          const headerRow = tbl[0];
                          const bodyRows = tbl.slice(1);
                          return (
                            <div
                              key={tIdx}
                              className="overflow-x-auto rounded-2xl ring-1 ring-white/[0.1] bg-[#07070A]"
                            >
                              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead>
                                  <tr className="border-b border-white/[0.1] bg-white/[0.04]">
                                    {headerRow.map((cell, cIdx) => (
                                      <th
                                        key={cIdx}
                                        className="px-4 py-3 font-mono-code text-[11px] uppercase tracking-wider text-zinc-200 font-semibold"
                                      >
                                        {cell}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-white/[0.06]">
                                  {bodyRows.map((row, rIdx) => (
                                    <tr
                                      key={rIdx}
                                      className="hover:bg-white/[0.025] transition-colors"
                                    >
                                      {row.map((cell, cIdx) => (
                                        <td
                                          key={cIdx}
                                          className="px-4 py-2.5 text-zinc-300 font-mono-code text-xs break-words"
                                        >
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Code Blocks */}
                    {passage.codeBlocks.length > 0 && (
                      <div className="space-y-3.5">
                        {passage.codeBlocks.map((code, cIdx) => {
                          const lineCount = code.split('\n').length;
                          return (
                            <div
                              key={cIdx}
                              className="rounded-2xl bg-[#060609] ring-1 ring-white/[0.1] overflow-hidden"
                            >
                              <div className="flex items-center justify-between px-3.5 py-2 bg-white/[0.03] border-b border-white/[0.07]">
                                <span className="inline-flex items-center gap-2 font-mono-code text-[11px] text-zinc-400">
                                  <Code size={13} className="text-emerald-400" />
                                  <span>
                                    Snippet #{cIdx + 1} · {lineCount} baris
                                  </span>
                                </span>
                                <CopyCodeButton
                                  content={code}
                                  label="Salin Kode"
                                  onCopied={() =>
                                    onNotify(
                                      `Snippet #${cIdx + 1} pada Bab #${passage.passageNumber} disalin`
                                    )
                                  }
                                />
                              </div>
                              <pre className="p-4 overflow-x-auto font-mono-code text-xs sm:text-[13px] leading-relaxed text-zinc-100">
                                <code>{code}</code>
                              </pre>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* External Reference Links */}
                    {passage.sourceUrls.length > 0 && (
                      <div className="pt-3 border-t border-white/[0.06]">
                        <p className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 mb-2">
                          Referensi &amp; Sumber Terkait ({passage.sourceUrls.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {passage.sourceUrls.slice(0, 8).map((url, uIdx) => {
                            let label = url;
                            try {
                              const parsed = new URL(url);
                              label =
                                parsed.hostname.replace(/^www\./, '') +
                                (parsed.pathname !== '/'
                                  ? parsed.pathname.slice(0, 28) +
                                    (parsed.pathname.length > 28 ? '…' : '')
                                  : '');
                            } catch {
                              label = url.slice(0, 42);
                            }
                            return (
                              <a
                                key={uIdx}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.035] hover:bg-white/[0.08] ring-1 ring-white/[0.08] px-2.5 py-1 font-mono-code text-[11px] text-zinc-300 hover:text-white transition-colors"
                                title={url}
                              >
                                <span className="truncate max-w-[230px]">{label}</span>
                                <ArrowSquareOut size={12} className="text-zinc-500 shrink-0" />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </BezelCard>
                </div>
              );
            })
          )}

          {/* Previous / Next Module Navigation */}
          <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prevTopic ? (
              <BezelCard
                interactive
                onClick={() => onSelectTopic(prevTopic.slug)}
                innerClassName="p-5 flex items-center gap-3.5"
              >
                <ArrowLeft size={18} className="text-zinc-400 shrink-0" />
                <div className="min-w-0">
                  <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                    Modul Sebelumnya
                  </span>
                  <p className="font-display text-lg text-zinc-100 truncate">
                    {prevTopic.topic}
                  </p>
                </div>
              </BezelCard>
            ) : (
              <div />
            )}

            {nextTopic && (
              <BezelCard
                interactive
                onClick={() => onSelectTopic(nextTopic.slug)}
                innerClassName="p-5 flex items-center justify-between gap-3.5 text-right"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                    Modul Selanjutnya
                  </span>
                  <p className="font-display text-lg text-zinc-100 truncate">
                    {nextTopic.topic}
                  </p>
                </div>
                <ArrowRight size={18} className="text-rose-400 shrink-0" />
              </BezelCard>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

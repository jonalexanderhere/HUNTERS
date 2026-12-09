import { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowSquareOut,
  BookmarkSimple,
  CalendarBlank,
  Clock,
  FlagBanner,
  GitBranch,
  ListBullets,
  TerminalWindow,
  User,
} from '@phosphor-icons/react';
import type { CtfArticleDetail } from '../../types/archive';
import { MarkdownProseRenderer } from './MarkdownProseRenderer';

interface CtfArticleReaderViewProps {
  ctfId: string;
  article: CtfArticleDetail | null;
  loading: boolean;
  isBookmarked: boolean;
  onBack: () => void;
  onToggleBookmark: () => void;
  onNotify: (msg: string) => void;
}

export function CtfArticleReaderView({
  ctfId,
  article,
  loading,
  isBookmarked,
  onBack,
  onToggleBookmark,
  onNotify,
}: CtfArticleReaderViewProps) {
  const outline = useMemo(() => {
    if (!article?.markdown) return [];
    const items: { domIdx: number; text: string; level: number }[] = [];
    const lines = article.markdown.split(/\r?\n/);
    let inFence = false;
    let domIdx = 0;

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (trimmed.startsWith('```')) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      const m = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (m) {
        const level = m[1].length;
        const cleanText = m[2].replace(/[`*_[\]]/g, '').trim();
        if (level >= 2 && cleanText) {
          items.push({ domIdx, text: cleanText, level });
        }
        domIdx += 1;
      }
    }
    return items;
  }, [article]);

  if (loading) {
    return (
      <div className="pt-10 pb-20 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-12 text-center">
          <p className="font-mono-code text-xs uppercase tracking-widest text-zinc-400">
            Memuat write-up CTF &amp; solver script ({ctfId})...
          </p>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="pt-10 pb-20 mx-auto max-w-3xl px-4 sm:px-6">
        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-10 text-center space-y-4">
          <p className="font-display text-xl text-zinc-100">
            Write-up CTF ({ctfId}) tidak ditemukan di bundel lokal.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-md bg-zinc-100 text-zinc-950 px-4 py-2 text-xs font-medium cursor-pointer"
          >
            <ArrowLeft size={14} weight="light" />
            <span>Kembali ke CTF Write-Ups</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-8 pb-20 mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
      {/* Top Utility Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 px-3 py-1.5 text-zinc-200 transition-colors cursor-pointer"
          >
            <ArrowLeft size={13} weight="light" />
            <span>Kembali ke CTF Write-Ups</span>
          </button>
          <span className="font-mono-code text-zinc-600">/</span>
          <span className="font-mono-code text-zinc-400">{article.team}</span>
          <span className="font-mono-code text-zinc-600">/</span>
          <span className="font-mono-code text-zinc-200">{article.category}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleBookmark}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
              isBookmarked
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                : 'border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 text-zinc-200'
            }`}
          >
            <BookmarkSimple size={14} weight={isBookmarked ? 'fill' : 'light'} />
            <span>{isBookmarked ? 'Tersimpan' : 'Simpan'}</span>
          </button>

          {article.url && (
            <a
              href={article.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 transition-colors"
            >
              <span>Repo GitHub</span>
              <ArrowSquareOut size={13} weight="light" />
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Editorial Reading Column */}
        <article className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-6">
          <header className="space-y-4 pb-6 border-b border-zinc-800">
            <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
              <span className="inline-flex items-center gap-1 rounded border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-violet-300">
                <FlagBanner size={12} weight="light" />
                {article.category}
              </span>
              {article.ctfEvent && (
                <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-200">
                  {article.ctfEvent}
                </span>
              )}
              {article.codeCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                  <TerminalWindow size={12} weight="light" />
                  {article.codeCount} Solver / Exploit
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#FAFAFA] leading-tight">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center gap-5 font-mono-code text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-zinc-300">
                <User size={13} weight="light" />
                {article.author || article.team}
              </span>
              {article.date && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarBlank size={13} weight="light" />
                  {article.date}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} weight="light" />
                {article.readingMinutes} menit baca
              </span>
            </div>
          </header>

          <div id="ctf-prose-root" className="max-w-[74ch]">
            <MarkdownProseRenderer markdown={article.markdown} onNotify={onNotify} />
          </div>
        </article>

        {/* Right Sticky Metadata & Outline Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 space-y-5">
          <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-3">
            <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-400 border-b border-zinc-800 pb-2">
              CTF Challenge Info
            </p>
            <dl className="space-y-2.5 text-xs">
              <div className="space-y-0.5">
                <dt className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                  Kompetisi
                </dt>
                <dd className="font-mono-code text-xs text-zinc-200 break-words">
                  {article.ctfEvent}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                  Tim / Penulis
                </dt>
                <dd className="font-mono-code text-xs text-zinc-200 break-words">
                  {article.team}
                  {article.author && article.author !== article.team ? ` (${article.author})` : ''}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                  Repositori
                </dt>
                <dd className="inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-300 break-all">
                  <GitBranch size={12} weight="light" className="shrink-0" />
                  <span>{article.repo}</span>
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                  Path Write-Up
                </dt>
                <dd className="font-mono-code text-[11px] text-zinc-400 break-all">
                  {article.path}
                </dd>
              </div>
            </dl>
          </div>

          {outline.length > 0 && (
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-2.5">
              <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-400 border-b border-zinc-800 pb-2 flex items-center gap-1.5">
                <ListBullets size={13} weight="light" />
                Outline ({outline.length})
              </p>
              <nav className="max-h-[55vh] overflow-y-auto space-y-0.5 pr-1">
                {outline.map((item) => (
                  <button
                    key={`${item.domIdx}-${item.text}`}
                    type="button"
                    onClick={() => {
                      const headings = document.querySelectorAll('#ctf-prose-root h3');
                      const target = headings[item.domIdx];
                      if (target) {
                        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                    className={`w-full text-left rounded px-2 py-1.5 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer ${
                      item.level >= 3 ? 'pl-4 text-[11px]' : 'font-medium'
                    }`}
                  >
                    <span className="line-clamp-2">{item.text}</span>
                  </button>
                ))}
              </nav>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

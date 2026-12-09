import { useMemo } from 'react';
import {
  ArrowLeft,
  CalendarBlank,
  Clock,
  FlagBanner,
  GitBranch,
  TerminalWindow,
  Translate,
  User,
} from '@phosphor-icons/react';
import type { CtfArticleDetail } from '../../types/archive';
import { MarkdownProseRenderer } from './MarkdownProseRenderer';
import { ReaderTopBar, ReadingProgressBar } from './ReaderToolbar';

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
  const { outline, hasNonLatin } = useMemo(() => {
    if (!article?.markdown) return { outline: [], hasNonLatin: false };
    const items: { domIdx: number; text: string; level: number }[] = [];
    const lines = article.markdown.split(/\r?\n/);
    let inFence = false;
    let fenceToken = '```';
    let domIdx = 0;

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!inFence && (trimmed.startsWith('```') || trimmed.startsWith('~~~'))) {
        inFence = true;
        fenceToken = trimmed.startsWith('~~~') ? '~~~' : '```';
        continue;
      }
      if (inFence && trimmed.startsWith(fenceToken)) {
        inFence = false;
        continue;
      }
      if (inFence) continue;
      const m = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (m) {
        const level = m[1].length;
        const cleanText = m[2]
          .replace(/\s+#+\s*$/, '')
          .replace(/\\([\\[\](){}*_#+\-.!`>~|])/g, '$1')
          .replace(/<[^>]+>/g, '')
          .replace(/[`*]/g, '')
          .trim();
        if (level >= 2 && cleanText) {
          items.push({ domIdx, text: cleanText, level });
        }
        domIdx += 1;
      }
    }

    const sample = `${article.title} ${article.markdown.slice(0, 2000)}`;
    const nonLatin = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff]/.test(sample);
    return { outline: items, hasNonLatin: nonLatin };
  }, [article]);

  const scrollToHeading = (domIdx: number) => {
    const headings = document.querySelectorAll('#ctf-prose-root [data-toc-heading="true"]');
    const target = headings[domIdx];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (loading) {
    return (
      <div className="pt-12 pb-24 mx-auto max-w-3xl px-4 sm:px-6 text-center">
        <p className="font-mono-code text-xs uppercase tracking-widest text-zinc-500">
          Memuat write-up CTF ({ctfId})...
        </p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="pt-12 pb-24 mx-auto max-w-2xl px-4 sm:px-6 text-center space-y-5">
        <p className="font-display text-2xl text-zinc-100">
          Write-up CTF ({ctfId}) tidak ditemukan di bundel lokal.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 text-zinc-950 px-4 py-2 text-xs font-medium cursor-pointer"
        >
          <ArrowLeft size={14} weight="light" />
          <span>Kembali ke CTF Write-Ups</span>
        </button>
      </div>
    );
  }

  return (
    <div className="pt-8 pb-28 mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
      <ReadingProgressBar />

      <ReaderTopBar
        backLabel="CTF Write-Ups"
        breadcrumb={`${article.team} / ${article.category}`}
        isBookmarked={isBookmarked}
        onBack={onBack}
        onToggleBookmark={onToggleBookmark}
        sourceUrl={article.url}
        sourceLabel="Repo GitHub"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <article className="lg:col-span-8 xl:col-span-9 min-w-0 max-w-[70ch] space-y-8">
          <header className="space-y-5 pb-8 border-b border-white/[0.07]">
            <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1 text-violet-300">
                <FlagBanner size={13} weight="light" />
                {article.category}
              </span>
              {article.ctfEvent && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span>{article.ctfEvent}</span>
                </>
              )}
              {article.codeCount > 0 && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <TerminalWindow size={13} weight="light" />
                    {article.codeCount} Solver
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium tracking-[-0.025em] text-white leading-[1.15]">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-code text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-zinc-200">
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
                {article.readingMinutes} mnt baca
              </span>
              {hasNonLatin && (
                <a
                  href={`https://translate.google.com/translate?sl=auto&tl=id&u=${encodeURIComponent(article.url)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] px-2.5 py-1 text-[11px] text-zinc-200 transition-colors"
                >
                  <Translate size={13} weight="light" className="text-emerald-300" />
                  <span>Terjemahkan ke ID</span>
                </a>
              )}
            </div>
          </header>

          {outline.length >= 3 && (
            <details className="lg:hidden rounded-xl border border-white/[0.08] bg-[#101014] px-4 py-3">
              <summary className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-zinc-300 cursor-pointer">
                Daftar Isi ({outline.length} Bagian)
              </summary>
              <nav className="mt-3 max-h-60 overflow-y-auto space-y-1 border-t border-white/[0.06] pt-2">
                {outline.map((item) => (
                  <button
                    key={`m-${item.domIdx}-${item.text}`}
                    type="button"
                    onClick={() => scrollToHeading(item.domIdx)}
                    className={`w-full text-left py-1 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer ${
                      item.level >= 3 ? 'pl-3 text-[11px]' : ''
                    }`}
                  >
                    <span className="line-clamp-2 leading-relaxed">{item.text}</span>
                  </button>
                ))}
              </nav>
            </details>
          )}

          <div id="ctf-prose-root">
            <MarkdownProseRenderer markdown={article.markdown} onNotify={onNotify} />
          </div>
        </article>

        {/* Minimal Unobtrusive Right Metadata & Outline */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24 space-y-8 pl-6 border-l border-white/[0.06]">
          <div className="space-y-3">
            <p className="font-mono-code text-[10px] uppercase tracking-[0.16em] text-zinc-500">
              Info Challenge
            </p>
            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="font-mono-code text-[10px] text-zinc-500">Kompetisi</dt>
                <dd className="text-zinc-200 mt-0.5 break-words">{article.ctfEvent}</dd>
              </div>
              <div>
                <dt className="font-mono-code text-[10px] text-zinc-500">Tim / Penulis</dt>
                <dd className="text-zinc-300 mt-0.5 break-words">
                  {article.team}
                  {article.author && article.author !== article.team ? ` (${article.author})` : ''}
                </dd>
              </div>
              <div>
                <dt className="font-mono-code text-[10px] text-zinc-500">Repositori</dt>
                <dd className="inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-400 mt-0.5 break-all">
                  <GitBranch size={11} weight="light" className="shrink-0" />
                  <span>{article.repo}</span>
                </dd>
              </div>
            </dl>
          </div>

          {outline.length > 0 && (
            <div className="space-y-3">
              <p className="font-mono-code text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                Daftar Isi
              </p>
              <nav className="max-h-[54vh] overflow-y-auto space-y-1 pr-1">
                {outline.map((item) => (
                  <button
                    key={`${item.domIdx}-${item.text}`}
                    type="button"
                    onClick={() => scrollToHeading(item.domIdx)}
                    className={`w-full text-left py-1 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer ${
                      item.level >= 3 ? 'pl-3 text-[11px]' : ''
                    }`}
                  >
                    <span className="line-clamp-2 leading-relaxed">{item.text}</span>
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

import { useMemo } from 'react';
import {
  ArrowLeft,
  CalendarBlank,
  Clock,
  TerminalWindow,
  User,
} from '@phosphor-icons/react';
import type { LabWriteupDetail, LabWriteupSummary } from '../../types/archive';
import { ReaderTopBar, ReadingProgressBar } from './ReaderToolbar';
import { SemanticBlocksRenderer } from './SemanticBlocksRenderer';

interface LabWriteupReaderViewProps {
  article: LabWriteupDetail | null;
  loading: boolean;
  isBookmarked: boolean;
  relatedArticles: LabWriteupSummary[];
  onBack: () => void;
  onToggleBookmark: () => void;
  onOpenArticle: (slug: string, shard?: number) => void;
  onNotify: (msg: string) => void;
}

export function LabWriteupReaderView({
  article,
  loading,
  isBookmarked,
  relatedArticles,
  onBack,
  onToggleBookmark,
  onOpenArticle,
  onNotify,
}: LabWriteupReaderViewProps) {
  const outline = useMemo(() => {
    if (!article) return [];
    const items: { id: string; text: string; level: number }[] = [];
    let counter = 0;
    for (const b of article.blocks) {
      if (b.type === 'heading') {
        counter += 1;
        items.push({ id: `lab-h-${counter}`, text: b.text, level: b.level });
      }
    }
    return items;
  }, [article]);

  if (loading) {
    return (
      <div className="pt-12 pb-24 mx-auto max-w-3xl px-4 sm:px-6 text-center">
        <p className="font-mono-code text-xs uppercase tracking-widest text-zinc-500">
          Memuat full write-up &amp; PoC...
        </p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="pt-12 pb-24 mx-auto max-w-2xl px-4 sm:px-6 text-center space-y-5">
        <p className="font-display text-2xl text-zinc-100">
          Artikel Write-Up tidak ditemukan.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 text-zinc-950 px-4 py-2 text-xs font-medium cursor-pointer"
        >
          <ArrowLeft size={14} weight="light" />
          <span>Kembali ke Lab Write-Ups</span>
        </button>
      </div>
    );
  }

  const hasSidebar = outline.length > 1;

  return (
    <div className="pt-8 pb-28 mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
      <ReadingProgressBar />

      <ReaderTopBar
        backLabel="Lab Write-Ups"
        breadcrumb={article.source}
        isBookmarked={isBookmarked}
        onBack={onBack}
        onToggleBookmark={onToggleBookmark}
        sourceUrl={article.url}
        sourceLabel={article.sourceBadge}
      />

      <div
        className={
          hasSidebar
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-12 items-start'
            : 'mx-auto max-w-[70ch]'
        }
      >
        <article
          className={
            hasSidebar
              ? 'lg:col-span-8 xl:col-span-9 min-w-0 max-w-[70ch] space-y-8'
              : 'space-y-8'
          }
        >
          <header className="space-y-5 pb-8 border-b border-white/[0.07]">
            <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs text-zinc-400">
              <span className="text-emerald-400">{article.source}</span>
              {article.codeCount > 0 && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span className="inline-flex items-center gap-1 text-zinc-300">
                    <TerminalWindow size={13} weight="light" />
                    {article.codeCount} PoC
                  </span>
                </>
              )}
              {article.cves.slice(0, 3).map((cve) => (
                <span key={cve} className="text-amber-300">
                  · {cve}
                </span>
              ))}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium tracking-[-0.025em] text-white leading-[1.15]">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-code text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-zinc-200">
                <User size={13} weight="light" />
                {article.author}
              </span>
              {article.publishedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarBlank size={13} weight="light" />
                  {article.publishedAt}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} weight="light" />
                {article.readingMinutes} mnt baca
              </span>
            </div>
          </header>

          <SemanticBlocksRenderer
            blocks={article.blocks}
            onNotify={onNotify}
            headingPrefix="lab"
          />

          {relatedArticles.length > 0 && (
            <div className="pt-12 mt-12 border-t border-white/[0.07] space-y-5">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                Write-Up Terkait
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedArticles.slice(0, 4).map((rel) => (
                  <button
                    key={rel.slug}
                    type="button"
                    onClick={() => onOpenArticle(rel.slug, rel.shard)}
                    className="rounded-xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] hover:bg-[#14141A] p-4 text-left space-y-2 transition-colors cursor-pointer"
                  >
                    <p className="font-mono-code text-[10px] text-zinc-500">
                      {rel.sourceBadge} · {rel.readingMinutes} mnt baca
                    </p>
                    <h4 className="font-display text-base font-medium text-zinc-100 line-clamp-2 leading-snug">
                      {rel.title}
                    </h4>
                  </button>
                ))}
              </div>
            </div>
          )}
        </article>

        {hasSidebar && (
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24 pl-6 border-l border-white/[0.06] space-y-3">
            <p className="font-mono-code text-[10px] uppercase tracking-[0.16em] text-zinc-500">
              Daftar Isi
            </p>
            <nav className="max-h-[65vh] overflow-y-auto space-y-1 pr-1">
              {outline.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(item.id);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`w-full text-left py-1 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer ${
                    item.level >= 3 ? 'pl-3 text-[11px]' : ''
                  }`}
                >
                  <span className="line-clamp-2 leading-relaxed">{item.text}</span>
                </button>
              ))}
            </nav>
          </aside>
        )}
      </div>
    </div>
  );
}

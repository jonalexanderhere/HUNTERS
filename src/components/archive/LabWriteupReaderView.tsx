import { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowSquareOut,
  BookmarkSimple,
  CalendarBlank,
  Clock,
  ListBullets,
  TerminalWindow,
  User,
} from '@phosphor-icons/react';
import type { LabWriteupDetail, LabWriteupSummary } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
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
        items.push({
          id: `lab-h-${counter}`,
          text: b.text,
          level: b.level,
        });
      }
    }
    return items;
  }, [article]);

  if (loading) {
    return (
      <div className="pt-32 pb-28 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <BezelCard innerClassName="p-16 text-center">
          <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-rose-400 animate-pulse">
            MEMUAT FULL WRITE-UP &amp; POC...
          </p>
        </BezelCard>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="pt-32 pb-28 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <BezelCard innerClassName="p-12 text-center space-y-4">
          <p className="font-display text-2xl text-zinc-100">
            Artikel Write-Up tidak ditemukan
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-full bg-[#F4F4F0] text-[#050505] px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft size={14} weight="light" />
            <span>Kembali ke Lab Write-Ups</span>
          </button>
        </BezelCard>
      </div>
    );
  }

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pt-28 pb-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 text-xs text-zinc-200 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer"
        >
          <ArrowLeft size={14} weight="light" />
          <span>Kembali ke Lab Write-Ups &amp; PoC</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleBookmark}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium ring-1 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
              isBookmarked
                ? 'bg-rose-500/20 text-rose-200 ring-rose-500/40'
                : 'bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 ring-white/[0.1]'
            }`}
          >
            <BookmarkSimple size={14} weight={isBookmarked ? 'fill' : 'light'} />
            <span>{isBookmarked ? 'Tersimpan' : 'Simpan Write-Up'}</span>
          </button>

          {article.url && (
            <a
              href={article.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 text-xs text-zinc-200 transition-colors"
            >
              <span>Artikel Sumber ({article.sourceBadge})</span>
              <ArrowSquareOut size={14} weight="light" />
            </a>
          )}
        </div>
      </div>

      {/* Article Hero Header */}
      <BezelCard glow="crimson" innerClassName="p-6 sm:p-10 space-y-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <Eyebrow tone="crimson">{article.source}</Eyebrow>
          {article.codeCount > 0 && (
            <Eyebrow tone="emerald">
              <TerminalWindow size={12} weight="light" />
              {article.codeCount} POC / CODE BLOCKS
            </Eyebrow>
          )}
          {article.cves.map((cve) => (
            <Eyebrow key={cve}>{cve}</Eyebrow>
          ))}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.025em] leading-[1.08] text-metallic max-w-4xl">
          {article.title}
        </h1>

        {article.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {article.tags.map((t) => (
              <span
                key={t}
                className="rounded-full bg-white/[0.045] ring-1 ring-white/[0.09] px-3 py-1 font-mono-code text-[11px] text-zinc-300"
              >
                #{t}
              </span>
            ))}
          </div>
        )}

        <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center gap-6 font-mono-code text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1.5 text-zinc-200">
            <User size={14} weight="light" className="text-rose-400" />
            {article.author}
          </span>
          {article.publishedAt && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarBlank size={14} weight="light" className="text-sky-400" />
              {article.publishedAt}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} weight="light" className="text-emerald-400" />
            {article.readingMinutes} menit baca
          </span>
        </div>
      </BezelCard>

      {/* 2-Column Content + Sticky Outline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {outline.length > 0 && (
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24">
            <BezelCard innerClassName="p-5">
              <p className="font-mono-code text-[10px] uppercase tracking-[0.22em] text-zinc-500 mb-3 flex items-center gap-2">
                <ListBullets size={14} weight="light" className="text-rose-400" />
                OUTLINE PEMBAHASAN ({outline.length})
              </p>
              <div className="max-h-[calc(100vh-14rem)] overflow-y-auto space-y-1 pr-1">
                {outline.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToHeading(item.id)}
                    className={`w-full text-left rounded-xl px-2.5 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] transition-colors cursor-pointer ${
                      item.level >= 3 ? 'pl-5 text-[11px]' : 'font-medium'
                    }`}
                  >
                    <span className="line-clamp-2 leading-snug">{item.text}</span>
                  </button>
                ))}
              </div>
            </BezelCard>
          </aside>
        )}

        <div
          className={
            outline.length > 0
              ? 'lg:col-span-8 xl:col-span-9 min-w-0 space-y-8'
              : 'lg:col-span-12 min-w-0 space-y-8'
          }
        >
          <BezelCard as="article" innerClassName="p-6 sm:p-10">
            <SemanticBlocksRenderer
              blocks={article.blocks}
              onNotify={onNotify}
              headingPrefix="lab"
            />
          </BezelCard>

          {relatedArticles.length > 0 && (
            <div className="space-y-4">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                WRITE-UP &amp; POC TERKAIT LAINNYA
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {relatedArticles.slice(0, 4).map((rel) => (
                  <BezelCard
                    key={rel.slug}
                    interactive
                    onClick={() => onOpenArticle(rel.slug, rel.shard)}
                    innerClassName="p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
                        <span className="text-rose-300 uppercase">{rel.sourceBadge}</span>
                        {rel.codeCount > 0 && (
                          <span className="text-emerald-300">{rel.codeCount} PoC</span>
                        )}
                      </div>
                      <h4 className="font-display text-lg font-medium text-zinc-100 line-clamp-2">
                        {rel.title}
                      </h4>
                    </div>
                    <span className="font-mono-code text-[11px] text-zinc-500">
                      {rel.publishedAt} · {rel.readingMinutes} mnt baca
                    </span>
                  </BezelCard>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

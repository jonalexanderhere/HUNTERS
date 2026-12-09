import { useMemo } from 'react';
import {
  ArrowLeft,
  CalendarBlank,
  Clock,
  CurrencyDollar,
  TerminalWindow,
  User,
} from '@phosphor-icons/react';
import type { ArchiveContentBlock, InlineNode, VaultArticleDetail } from '../../types/archive';
import { ReaderTopBar, ReadingProgressBar } from './ReaderToolbar';
import { SemanticBlocksRenderer } from './SemanticBlocksRenderer';

function flattenInlines(nodes: InlineNode[]): string {
  return nodes
    .map((n) => {
      if (n.t === 'text' || n.t === 'code') return n.v;
      if (n.t === 'br') return ' ';
      return flattenInlines(n.c);
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeLeadingBlocks(
  blocks: ArchiveContentBlock[],
  title: string
): ArchiveContentBlock[] {
  const normTitle = title.toLowerCase().replace(/[^a-z0-9]+/g, '');
  let start = 0;
  while (start < Math.min(blocks.length, 5)) {
    const b = blocks[start];
    let text = '';
    if (b.type === 'heading') text = b.text.trim();
    else if (b.type === 'paragraph') text = flattenInlines(b.inlines);
    else break;

    const norm = text.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const isBackLink = /^(back to blog|back to home|home|blog|← back)$/i.test(text);
    const isStandaloneDate =
      /^(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}$/i.test(
        text
      ) || /^\d{4}-\d{2}-\d{2}$/.test(text);
    const isDupTitle = Boolean(norm && normTitle && (norm === normTitle || normTitle.includes(norm) && norm.length > 20));

    if (isBackLink || isStandaloneDate || isDupTitle) {
      start += 1;
      continue;
    }
    break;
  }
  return start > 0 ? blocks.slice(start) : blocks;
}

interface VaultArticleReaderViewProps {
  articleId: string;
  article: VaultArticleDetail | null;
  loading: boolean;
  isBookmarked: boolean;
  onBack: () => void;
  onToggleBookmark: () => void;
  onNotify: (msg: string) => void;
}

export function VaultArticleReaderView({
  articleId,
  article,
  loading,
  isBookmarked,
  onBack,
  onToggleBookmark,
  onNotify,
}: VaultArticleReaderViewProps) {
  const cleanBlocks = useMemo(
    () => (article ? sanitizeLeadingBlocks(article.blocks, article.title) : []),
    [article]
  );

  const outline = useMemo(() => {
    const items: { id: string; text: string; level: number }[] = [];
    let counter = 0;
    for (const b of cleanBlocks) {
      if (b.type === 'heading') {
        counter += 1;
        items.push({ id: `vault-h-${counter}`, text: b.text, level: b.level });
      }
    }
    return items;
  }, [cleanBlocks]);

  if (loading) {
    return (
      <div className="pt-12 pb-24 mx-auto max-w-3xl px-4 sm:px-6 text-center">
        <p className="font-mono-code text-xs uppercase tracking-widest text-zinc-500">
          Memuat write-up ({articleId})...
        </p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="pt-12 pb-24 mx-auto max-w-2xl px-4 sm:px-6 text-center space-y-5">
        <p className="font-display text-2xl text-zinc-100">
          Write-up ({articleId}) tidak ditemukan di bundel lokal.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 text-zinc-950 px-4 py-2 text-xs font-medium cursor-pointer"
        >
          <ArrowLeft size={14} weight="light" />
          <span>Kembali ke Write-Ups</span>
        </button>
      </div>
    );
  }

  const detailEntries = article.details ? Object.entries(article.details) : [];
  const hasSidebar = outline.length > 1 || detailEntries.length > 0;

  return (
    <div className="pt-8 pb-28 mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
      <ReadingProgressBar />

      <ReaderTopBar
        backLabel="Write-Ups"
        breadcrumb={`${article.sourceLabel} / ${article.category}`}
        isBookmarked={isBookmarked}
        onBack={onBack}
        onToggleBookmark={onToggleBookmark}
        sourceUrl={article.url}
        sourceLabel="Sumber Asli"
      />

      <div
        className={
          hasSidebar
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-12 items-start'
            : 'mx-auto max-w-[70ch]'
        }
      >
        {/* Main Clean Reading Column */}
        <article
          className={
            hasSidebar
              ? 'lg:col-span-8 xl:col-span-9 min-w-0 max-w-[70ch] space-y-8'
              : 'space-y-8'
          }
        >
          <header className="space-y-5 pb-8 border-b border-white/[0.07]">
            <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs text-zinc-400">
              <span className="text-emerald-400">{article.category}</span>
              {article.program && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span>{article.program}</span>
                </>
              )}
              {article.bounty && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-300 font-medium">
                    <CurrencyDollar size={13} weight="light" />
                    {article.bounty.replace(/^\$/, '')}
                  </span>
                </>
              )}
              {article.codeCount > 0 && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span className="inline-flex items-center gap-1 text-zinc-300">
                    <TerminalWindow size={13} weight="light" />
                    {article.codeCount} PoC
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium tracking-[-0.025em] text-white leading-[1.15]">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-code text-xs text-zinc-400">
              {article.authors && (
                <span className="inline-flex items-center gap-1.5 text-zinc-200">
                  <User size={13} weight="light" />
                  {article.authors}
                </span>
              )}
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
            </div>
          </header>

          <SemanticBlocksRenderer
            blocks={cleanBlocks}
            onNotify={onNotify}
            headingPrefix="vault"
          />
        </article>

        {/* Minimal Unobtrusive Right Outline */}
        {hasSidebar && (
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24 space-y-8 pl-6 border-l border-white/[0.06]">
            {detailEntries.length > 0 && (
              <div className="space-y-3">
                <p className="font-mono-code text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  Ringkasan Teknis
                </p>
                <dl className="space-y-2.5 text-xs">
                  {detailEntries.map(([k, v]) => (
                    <div key={k} className="space-y-0.5">
                      <dt className="font-mono-code text-[10px] text-zinc-500">{k}</dt>
                      <dd className="text-zinc-300 break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {outline.length > 1 && (
              <div className="space-y-3">
                <p className="font-mono-code text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  Daftar Isi
                </p>
                <nav className="max-h-[58vh] overflow-y-auto space-y-1 pr-2 pb-8">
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
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

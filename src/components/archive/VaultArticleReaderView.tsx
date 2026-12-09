import { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowSquareOut,
  BookmarkSimple,
  CalendarBlank,
  Clock,
  CurrencyDollar,
  ListBullets,
  TerminalWindow,
  User,
} from '@phosphor-icons/react';
import type { VaultArticleDetail } from '../../types/archive';
import { SemanticBlocksRenderer } from './SemanticBlocksRenderer';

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
  const outline = useMemo(() => {
    if (!article) return [];
    const items: { id: string; text: string; level: number }[] = [];
    let counter = 0;
    for (const b of article.blocks) {
      if (b.type === 'heading') {
        counter += 1;
        items.push({ id: `vault-h-${counter}`, text: b.text, level: b.level });
      }
    }
    return items;
  }, [article]);

  if (loading) {
    return (
      <div className="pt-10 pb-20 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-12 text-center">
          <p className="font-mono-code text-xs uppercase tracking-widest text-zinc-400">
            Memuat write-up lengkap ({articleId})...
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
            Artikel write-up ({articleId}) tidak ditemukan di bundel lokal.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-md bg-zinc-100 text-zinc-950 px-4 py-2 text-xs font-medium cursor-pointer"
          >
            <ArrowLeft size={14} weight="light" />
            <span>Kembali ke Write-Ups</span>
          </button>
        </div>
      </div>
    );
  }

  const detailEntries = article.details ? Object.entries(article.details) : [];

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
            <span>Kembali ke Write-Ups</span>
          </button>
          <span className="font-mono-code text-zinc-600">/</span>
          <span className="font-mono-code text-zinc-400">{article.sourceLabel}</span>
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
              <span>Sumber Asli</span>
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
              <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                {article.category}
              </span>
              {article.program && (
                <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                  {article.program}
                </span>
              )}
              {article.bounty && (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300 font-semibold">
                  <CurrencyDollar size={12} weight="light" />
                  {article.bounty.replace(/^\$/, '')}
                </span>
              )}
              {article.codeCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                  <TerminalWindow size={12} weight="light" />
                  {article.codeCount} PoC
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#FAFAFA] leading-tight">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center gap-5 font-mono-code text-xs text-zinc-400">
              {article.authors && (
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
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
                {article.readingMinutes} menit baca
              </span>
            </div>
          </header>

          <div className="max-w-[74ch]">
            <SemanticBlocksRenderer
              blocks={article.blocks}
              onNotify={onNotify}
              headingPrefix="vault"
            />
          </div>
        </article>

        {/* Right Sticky Metadata & Outline Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 space-y-5">
          {detailEntries.length > 0 && (
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-3">
              <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-400 border-b border-zinc-800 pb-2">
                Technical Facts
              </p>
              <dl className="space-y-2.5 text-xs">
                {detailEntries.map(([k, v]) => (
                  <div key={k} className="space-y-0.5">
                    <dt className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500">
                      {k}
                    </dt>
                    <dd className="font-mono-code text-xs text-zinc-200 break-words">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {outline.length > 0 && (
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-2.5">
              <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-400 border-b border-zinc-800 pb-2 flex items-center gap-1.5">
                <ListBullets size={13} weight="light" />
                Outline ({outline.length})
              </p>
              <nav className="max-h-[55vh] overflow-y-auto space-y-0.5 pr-1">
                {outline.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(item.id);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

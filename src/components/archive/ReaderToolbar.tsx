import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowSquareOut, BookmarkSimple, TextAa } from '@phosphor-icons/react';

export type ReaderScale = 'sm' | 'md' | 'lg';

const SCALE_KEY = 'hunters-reader-scale';

function readStoredScale(): ReaderScale {
  if (typeof window === 'undefined') return 'md';
  const v = window.localStorage.getItem(SCALE_KEY);
  return v === 'sm' || v === 'lg' ? v : 'md';
}

function applyScaleToDom(scale: ReaderScale) {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-reader-scale', scale);
  }
}

/**
 * Slim reading progress bar fixed at the very top of the viewport while reading.
 */
export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="no-print fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-emerald-400/85 origin-left transition-transform duration-150"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}

/**
 * Clean font-size toggle (A- / A / A+) shared across all Write-Up, CTF, Lab, Report & News readers.
 */
export function ReaderFontSizeControl() {
  const [scale, setScale] = useState<ReaderScale>(() => {
    const initial = readStoredScale();
    applyScaleToDom(initial);
    return initial;
  });

  const selectScale = (next: ReaderScale) => {
    setScale(next);
    applyScaleToDom(next);
    try {
      window.localStorage.setItem(SCALE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#101014] p-0.5 font-mono-code text-[11px]"
      title="Ukuran teks bacaan"
    >
      <span className="px-1.5 text-zinc-500 hidden sm:inline-flex items-center">
        <TextAa size={13} weight="light" />
      </span>
      {(
        [
          { id: 'sm', label: 'A-' },
          { id: 'md', label: 'A' },
          { id: 'lg', label: 'A+' },
        ] as const
      ).map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => selectScale(opt.id)}
          aria-pressed={scale === opt.id}
          className={`rounded-md px-2 py-1 transition-colors cursor-pointer ${
            scale === opt.id
              ? 'bg-zinc-100 text-zinc-950 font-semibold'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

interface ReaderTopBarProps {
  backLabel: string;
  breadcrumb?: string;
  isBookmarked?: boolean;
  onBack: () => void;
  onToggleBookmark?: () => void;
  sourceUrl?: string;
  sourceLabel?: string;
  extraLink?: { href: string; label: string };
}

/**
 * Minimal, consistent top utility bar for all Write-Up & News readers.
 */
export function ReaderTopBar({
  backLabel,
  breadcrumb,
  isBookmarked,
  onBack,
  onToggleBookmark,
  sourceUrl,
  sourceLabel = 'Sumber Asli',
  extraLink,
}: ReaderTopBarProps) {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/[0.07]">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101014] hover:bg-[#17171D] px-3 py-1.5 text-xs text-zinc-200 transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft size={13} weight="light" />
          <span>{backLabel}</span>
        </button>
        {breadcrumb && (
          <span className="hidden md:inline font-mono-code text-xs text-zinc-500 truncate max-w-[300px]">
            {breadcrumb}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ReaderFontSizeControl />

        {onToggleBookmark && (
          <button
            type="button"
            onClick={onToggleBookmark}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
              isBookmarked
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-white/[0.08] bg-[#101014] hover:bg-[#17171D] text-zinc-200'
            }`}
          >
            <BookmarkSimple size={13} weight={isBookmarked ? 'fill' : 'light'} />
            <span className="hidden sm:inline">{isBookmarked ? 'Tersimpan' : 'Simpan'}</span>
          </button>
        )}

        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101014] hover:bg-[#17171D] px-3 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors"
          >
            <span>{sourceLabel}</span>
            <ArrowSquareOut size={12} weight="light" />
          </a>
        )}

        {extraLink && (
          <a
            href={extraLink.href}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101014] hover:bg-[#17171D] px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <span>{extraLink.label}</span>
            <ArrowSquareOut size={12} weight="light" />
          </a>
        )}
      </div>
    </div>
  );
}

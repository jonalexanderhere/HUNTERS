import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookmarkSimple,
  Books,
  DownloadSimple,
  MagnifyingGlass,
  Shuffle,
} from '@phosphor-icons/react';

interface ArchiveNavProps {
  isReaderMode: boolean;
  activeTopicTitle?: string;
  bookmarkCount: number;
  onGoHome: () => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
  onOpenRandomTopic: () => void;
}

const HOME_LINKS = [
  { id: 'overview', label: 'Overview', index: '01' },
  { id: 'topics', label: '64 Modul WU', index: '02' },
  { id: 'passages', label: 'Indeks 1.123 WU', index: '03' },
];

export function ArchiveNav({
  isReaderMode,
  activeTopicTitle,
  bookmarkCount,
  onGoHome,
  onScrollToSection,
  onOpenSearch,
  onOpenBookmarks,
  onOpenRandomTopic,
}: ArchiveNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <header className="no-print fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-6xl">
        <nav
          aria-label="HUNTERS Write-Up Archive Navigation"
          className="flex items-center justify-between gap-2 md:gap-3 rounded-full bg-[#0A0A0D]/85 backdrop-blur-2xl ring-1 ring-white/[0.12] px-2.5 py-2 shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onGoHome}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full hover:bg-white/[0.05] transition-colors duration-300 cursor-pointer shrink-0"
            >
              <img
                src="/logo-h-monogram.png"
                alt="HUNTERS Monogram"
                className="h-7 w-7 object-contain brightness-125 saturate-115"
              />
              <span className="hidden sm:inline-block h-4 w-px bg-white/10" />
              <span className="font-mono-code text-[11px] tracking-[0.18em] text-zinc-100 whitespace-nowrap">
                HUNTERS <span className="text-rose-400">//</span> WU
              </span>
            </button>

            {isReaderMode && (
              <div className="hidden md:flex items-center gap-2 min-w-0 pl-1">
                <button
                  type="button"
                  onClick={onGoHome}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.09] px-3 py-1 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft size={13} weight="bold" />
                  <span>Katalog</span>
                </button>
                {activeTopicTitle && (
                  <span className="truncate font-mono-code text-xs text-zinc-400 max-w-[220px] lg:max-w-[320px]">
                    / {activeTopicTitle}
                  </span>
                )}
              </div>
            )}
          </div>

          {!isReaderMode && (
            <div className="hidden lg:flex items-center gap-1">
              {HOME_LINKS.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onScrollToSection(link.id)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  {link.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] hover:bg-white/[0.11] ring-1 ring-white/[0.11] px-3 sm:px-3.5 py-1.5 text-xs text-zinc-200 transition-colors cursor-pointer"
              title="Cari Write-Up (Ctrl+K)"
            >
              <MagnifyingGlass size={14} weight="bold" className="text-rose-400" />
              <span className="hidden sm:inline text-zinc-300">Cari WU...</span>
              <kbd className="hidden md:inline-block rounded bg-black/50 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400 ring-1 ring-white/10">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onOpenRandomTopic}
              title="Buka Topik Write-Up Acak"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.09] px-3 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <Shuffle size={14} weight="regular" />
              <span className="hidden xl:inline">Acak</span>
            </button>

            <button
              type="button"
              onClick={onOpenBookmarks}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F0] hover:bg-white text-[#050505] px-3.5 py-1.5 text-xs font-semibold transition-transform active:scale-[0.98] cursor-pointer"
            >
              <BookmarkSimple size={14} weight="fill" />
              <span className="hidden sm:inline">Tersimpan</span>
              <span className="rounded-full bg-[#050505]/12 px-1.5 py-0.2 font-mono-code text-[10px] font-bold">
                {bookmarkCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menuOpen}
              className="lg:hidden relative w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] flex items-center justify-center cursor-pointer"
            >
              <span
                className={`absolute w-4 h-[1.5px] bg-zinc-100 rounded-full transition-transform duration-300 ${
                  menuOpen ? 'rotate-45 translate-y-0' : '-translate-y-[3.5px]'
                }`}
              />
              <span
                className={`absolute w-4 h-[1.5px] bg-zinc-100 rounded-full transition-transform duration-300 ${
                  menuOpen ? '-rotate-45 translate-y-0' : 'translate-y-[3.5px]'
                }`}
              />
            </button>
          </div>
        </nav>
      </header>

      <div
        aria-hidden={!menuOpen}
        className={`no-print fixed inset-0 z-40 bg-[#050505]/95 backdrop-blur-3xl transition-opacity duration-300 lg:hidden ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="mx-auto max-w-2xl h-full px-6 pt-24 pb-10 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-2">
            <p className="font-mono-code text-[11px] uppercase tracking-[0.22em] text-zinc-500 mb-4">
              DIREKTORI WRITE-UP
            </p>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onGoHome();
              }}
              className="w-full flex items-center justify-between py-3.5 border-b border-white/[0.08] text-left cursor-pointer"
            >
              <span className="font-display text-2xl font-medium text-zinc-100">
                Beranda Katalog WU
              </span>
              <Books size={20} className="text-rose-400" />
            </button>

            {HOME_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onGoHome();
                  window.setTimeout(() => onScrollToSection(link.id), 60);
                }}
                className="w-full flex items-baseline justify-between py-3.5 border-b border-white/[0.06] text-left cursor-pointer"
              >
                <span className="font-display text-2xl font-medium text-zinc-300">
                  {link.label}
                </span>
                <span className="font-mono-code text-xs text-zinc-500">/{link.index}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-6">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenRandomTopic();
              }}
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] ring-1 ring-white/[0.12] px-4 py-2.5 text-xs text-zinc-100 cursor-pointer"
            >
              <Shuffle size={14} />
              <span>Buka Write-Up Acak</span>
            </button>
            <a
              href="/archive/archive-export.csv"
              download="hunters-writeup-archive.csv"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] ring-1 ring-white/[0.12] px-4 py-2.5 text-xs text-zinc-100"
            >
              <DownloadSimple size={14} />
              <span>Unduh CSV Lengkap</span>
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

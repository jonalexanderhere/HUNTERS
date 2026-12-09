import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookmarkSimple,
  GithubLogo,
  MagnifyingGlass,
  Shuffle,
} from '@phosphor-icons/react';
import { GITHUB_REPO_URL } from '../../lib/archiveApi';
import type { PortalTab } from '../../types/archive';

interface ArchiveNavProps {
  activeTab: PortalTab;
  isReaderMode: boolean;
  activeReaderTitle?: string;
  bookmarkCount: number;
  onSelectTab: (tab: PortalTab) => void;
  onBackFromReader: () => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
  onOpenRandomTopic: () => void;
}

const PORTAL_TABS: { id: PortalTab; label: string; isLive?: boolean }[] = [
  { id: 'home', label: 'Home' },
  { id: 'vault', label: 'Write-Ups' },
  { id: 'breach-news', label: 'Breach Live', isLive: true },
  { id: 'tools', label: 'Tools' },
  { id: 'payloads', label: 'Payloads' },
  { id: 'bypasses', label: 'Bypasses' },
  { id: 'intel', label: 'CVE & CSIRT' },
  { id: 'creator', label: 'Creator' },
];

export function ArchiveNav({
  activeTab,
  isReaderMode,
  activeReaderTitle,
  bookmarkCount,
  onSelectTab,
  onBackFromReader,
  onOpenSearch,
  onOpenBookmarks,
  onOpenRandomTopic,
}: ArchiveNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <>
      {/* Fluid Floating Island Navbar (detached from top edge, double-bezel glass pill) */}
      <header className="no-print fixed top-4 sm:top-5 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <div className="pointer-events-auto mx-auto w-full max-w-6xl xl:w-max xl:max-w-[calc(100vw-2rem)] rounded-full p-1 bg-white/[0.045] ring-1 ring-white/[0.11] backdrop-blur-2xl shadow-[0_24px_64px_-22px_rgba(0,0,0,0.92)]">
          <div className="rounded-full bg-[#09090D]/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)] px-2.5 sm:px-3.5 py-1.5 flex items-center justify-between gap-2 sm:gap-3">
            {/* Brand Pill */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSelectTab('home');
                }}
                className="group flex items-center gap-2 rounded-full pl-1 pr-2.5 py-1 hover:bg-white/[0.05] transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer shrink-0"
              >
                <span className="w-7 h-7 rounded-full bg-white/[0.06] ring-1 ring-white/[0.12] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                  <img
                    src="/logo-h-monogram.png"
                    alt="HUNTERS"
                    className="h-4 w-4 object-contain brightness-125"
                  />
                </span>
                <span className="font-mono-code text-[11px] font-semibold tracking-[0.16em] text-zinc-100">
                  HUNTERS
                </span>
              </button>

              {isReaderMode ? (
                <div className="hidden md:flex items-center gap-2 min-w-0 pl-2 border-l border-white/[0.09]">
                  <button
                    type="button"
                    onClick={onBackFromReader}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] px-3 py-1.5 text-xs text-zinc-100 transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer shrink-0"
                  >
                    <ArrowLeft size={12} weight="light" />
                    <span>Kembali</span>
                  </button>
                  {activeReaderTitle && (
                    <span className="truncate font-mono-code text-[11px] text-zinc-400 max-w-[260px]">
                      {activeReaderTitle}
                    </span>
                  )}
                </div>
              ) : (
                <nav
                  aria-label="Navigasi Utama"
                  className="hidden lg:flex items-center gap-0.5 pl-1"
                >
                  {PORTAL_TABS.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => onSelectTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer active:scale-[0.97] transition-[transform,background-color,color] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                          active
                            ? 'bg-[#F4F4F5] text-[#050505] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
                        }`}
                      >
                        {tab.isLive && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                              active ? 'bg-rose-600' : 'bg-rose-400'
                            }`}
                          />
                        )}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>

            {/* Utility Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenSearch}
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.04] hover:bg-white/[0.09] ring-1 ring-white/[0.09] px-3 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
                title="Pencarian Global (Ctrl+K)"
              >
                <MagnifyingGlass size={13} weight="light" />
                <span className="hidden xl:inline text-[11px]">Cari...</span>
                <kbd className="hidden sm:inline rounded-full bg-black/50 ring-1 ring-white/[0.08] px-1.5 py-0.5 font-mono-code text-[9px] text-zinc-400">
                  ⌘K
                </kbd>
              </button>

              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                title="Repository GitHub HUNTERS"
                className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.04] hover:bg-white/[0.1] ring-1 ring-white/[0.09] text-zinc-300 hover:text-white transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
              >
                <GithubLogo size={14} weight="light" />
              </a>

              <button
                type="button"
                onClick={onOpenRandomTopic}
                title="Buka Write-Up Acak"
                className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.04] hover:bg-white/[0.1] ring-1 ring-white/[0.09] text-zinc-400 hover:text-white transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
              >
                <Shuffle size={13} weight="light" />
              </button>

              <button
                type="button"
                onClick={onOpenBookmarks}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] ring-1 ring-white/[0.09] px-2.5 py-1.5 text-xs text-zinc-200 transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
                title="Daftar Tersimpan"
              >
                <BookmarkSimple size={13} weight={bookmarkCount > 0 ? 'fill' : 'light'} />
                <span className="font-mono-code text-[10px] text-zinc-400">{bookmarkCount}</span>
              </button>

              {/* Morphing 2-Line Hamburger -> Perfect X */}
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
                aria-expanded={menuOpen}
                className="lg:hidden relative inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.06] ring-1 ring-white/[0.12] text-zinc-100 cursor-pointer"
              >
                <span
                  className={`absolute h-[1.5px] w-3.5 rounded-full bg-zinc-100 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    menuOpen ? 'rotate-45 translate-y-0' : '-translate-y-[3px]'
                  }`}
                />
                <span
                  className={`absolute h-[1.5px] w-3.5 rounded-full bg-zinc-100 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    menuOpen ? '-rotate-45 translate-y-0' : 'translate-y-[3px]'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Spacer for detached floating island nav */}
      <div className="h-20 sm:h-24 no-print" aria-hidden="true" />

      {/* Full-Screen Heavy Glass Modal Expansion with Staggered Mask Reveal */}
      <div
        className={`no-print lg:hidden fixed inset-0 z-30 backdrop-blur-3xl bg-[#050505]/92 transition-opacity duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="min-h-[100dvh] flex flex-col justify-between px-6 pt-28 pb-10 max-w-lg mx-auto">
          <nav aria-label="Menu Layar Penuh" className="space-y-2">
            {PORTAL_TABS.map((tab, idx) => {
              const active = !isReaderMode && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSelectTab(tab.id);
                  }}
                  style={{
                    transitionDelay: menuOpen ? `${idx * 45 + 60}ms` : '0ms',
                    transitionTimingFunction: 'cubic-bezier(0.32, 0.72, 0, 1)',
                  }}
                  className={`w-full flex items-center justify-between rounded-2xl px-4 py-3 text-left font-display text-2xl font-medium transition-[transform,opacity,background-color] duration-700 cursor-pointer ${
                    menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                  } ${
                    active
                      ? 'bg-white/[0.08] text-white ring-1 ring-white/[0.14]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    {tab.isLive && (
                      <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
                    )}
                    <span>{tab.label}</span>
                  </span>
                  <ArrowUpRight size={18} weight="light" className="text-zinc-500" />
                </button>
              );
            })}
          </nav>

          <div
            style={{
              transitionDelay: menuOpen ? '420ms' : '0ms',
              transitionTimingFunction: 'cubic-bezier(0.32, 0.72, 0, 1)',
            }}
            className={`pt-6 border-t border-white/[0.08] flex items-center justify-between transition-[transform,opacity] duration-700 ${
              menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
            }`}
          >
            <span className="font-mono-code text-[11px] text-zinc-500">
              HUNTERS // ARCHIVE
            </span>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] ring-1 ring-white/[0.12] px-4 py-2 text-xs text-zinc-200"
            >
              <GithubLogo size={14} weight="light" />
              <span>GitHub Repo</span>
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookmarkSimple,
  GithubLogo,
  MagnifyingGlass,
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
  { id: 'breach-news', label: 'News', isLive: true },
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
      <header className="no-print sticky top-0 z-40 border-b border-white/[0.07] bg-[#09090B]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onSelectTab('home');
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <img
                src="/logo-h-monogram.png"
                alt="HUNTERS"
                className="h-5 w-5 object-contain brightness-125"
              />
              <span className="font-mono-code text-xs font-semibold tracking-[0.14em] text-white">
                HUNTERS
              </span>
            </button>

            {isReaderMode ? (
              <div className="hidden md:flex items-center gap-2.5 min-w-0 pl-4 border-l border-white/[0.08]">
                <button
                  type="button"
                  onClick={onBackFromReader}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft size={13} weight="light" />
                  <span>Kembali</span>
                </button>
                {activeReaderTitle && (
                  <span className="truncate text-xs text-zinc-400 max-w-[480px]">
                    {activeReaderTitle}
                  </span>
                )}
              </div>
            ) : (
              <nav aria-label="Navigasi Utama" className="hidden lg:flex items-center gap-1">
                {PORTAL_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onSelectTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-white/[0.09] text-white font-medium'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                      }`}
                    >
                      {tab.isLive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                      )}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#101014] hover:border-white/[0.16] px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
              title="Pencarian Global (Ctrl+K)"
            >
              <MagnifyingGlass size={13} weight="light" />
              <span className="hidden sm:inline">Cari</span>
              <kbd className="hidden md:inline font-mono-code text-[10px] text-zinc-500">⌘K</kbd>
            </button>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              title="GitHub HUNTERS"
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.08] bg-[#101014] hover:border-white/[0.16] text-zinc-400 hover:text-white transition-colors"
            >
              <GithubLogo size={14} weight="light" />
            </a>

            <button
              type="button"
              onClick={onOpenBookmarks}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101014] hover:border-white/[0.16] px-2.5 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title="Daftar Tersimpan"
            >
              <BookmarkSimple size={13} weight={bookmarkCount > 0 ? 'fill' : 'light'} />
              <span className="font-mono-code text-[11px] text-zinc-400">{bookmarkCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menuOpen}
              className="lg:hidden relative inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.08] bg-[#101014] text-zinc-200 cursor-pointer"
            >
              <span
                className={`absolute h-[1.5px] w-3.5 rounded-full bg-zinc-200 transition-transform duration-300 ${
                  menuOpen ? 'rotate-45 translate-y-0' : '-translate-y-[3px]'
                }`}
              />
              <span
                className={`absolute h-[1.5px] w-3.5 rounded-full bg-zinc-200 transition-transform duration-300 ${
                  menuOpen ? '-rotate-45 translate-y-0' : 'translate-y-[3px]'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Simple Mobile Drawer */}
        {menuOpen && (
          <div className="lg:hidden border-t border-white/[0.07] bg-[#09090B] px-4 py-3 space-y-1">
            {PORTAL_TABS.map((tab) => {
              const active = !isReaderMode && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSelectTab(tab.id);
                  }}
                  className={`w-full flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm cursor-pointer transition-colors ${
                    active ? 'bg-white/[0.08] text-white font-medium' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.isLive && <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>
    </>
  );
}

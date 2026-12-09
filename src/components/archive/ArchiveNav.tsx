import { useState } from 'react';
import {
  ArrowLeft,
  BookmarkSimple,
  List,
  MagnifyingGlass,
  Shuffle,
  X,
} from '@phosphor-icons/react';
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

const PORTAL_TABS: { id: PortalTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'vault', label: 'Write-Ups' },
  { id: 'tools', label: 'Tools' },
  { id: 'payloads', label: 'Payloads' },
  { id: 'bypasses', label: 'Bypasses' },
  { id: 'intel', label: 'CVE & Bounty' },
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

  return (
    <header className="no-print sticky top-0 z-40 border-b border-zinc-800/90 bg-[#09090B]/92 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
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
              className="h-6 w-6 object-contain brightness-125"
            />
            <span className="font-mono-code text-xs font-semibold tracking-wider text-zinc-100">
              HUNTERS
            </span>
            <span className="hidden sm:inline font-mono-code text-[11px] text-zinc-500">
              / archive
            </span>
          </button>

          {isReaderMode ? (
            <div className="hidden md:flex items-center gap-2 min-w-0 pl-2 border-l border-zinc-800">
              <button
                type="button"
                onClick={onBackFromReader}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft size={12} weight="light" />
                <span>Kembali</span>
              </button>
              {activeReaderTitle && (
                <span className="truncate font-mono-code text-xs text-zinc-400 max-w-[260px]">
                  {activeReaderTitle}
                </span>
              )}
            </div>
          ) : (
            <nav aria-label="Navigasi Utama" className="hidden lg:flex items-center gap-1 h-14">
              {PORTAL_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    className={`h-full px-3 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-zinc-100 text-zinc-100'
                        : 'border-transparent text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            title="Pencarian Global (Ctrl+K)"
          >
            <MagnifyingGlass size={14} weight="light" />
            <span className="hidden sm:inline">Cari...</span>
            <kbd className="hidden md:inline rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenRandomTopic}
            title="Buka Write-Up Acak"
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-md border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <Shuffle size={14} weight="light" />
          </button>

          <button
            type="button"
            onClick={onOpenBookmarks}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 transition-colors cursor-pointer"
          >
            <BookmarkSimple size={14} weight={bookmarkCount > 0 ? 'fill' : 'light'} />
            <span className="hidden sm:inline">Tersimpan</span>
            <span className="font-mono-code text-[11px] text-zinc-400">
              {bookmarkCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md border border-zinc-800 bg-zinc-900 text-zinc-300 cursor-pointer"
          >
            {menuOpen ? <X size={15} weight="light" /> : <List size={15} weight="light" />}
          </button>
        </div>
      </div>

      {/* Crisp Mobile Dropdown Menu */}
      {menuOpen && (
        <div className="lg:hidden border-t border-zinc-800 bg-[#09090B] px-4 py-3 space-y-1">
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
                className={`w-full text-left rounded-md px-3 py-2 text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-zinc-800 text-zinc-100 font-medium'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}

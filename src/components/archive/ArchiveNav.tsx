import { useState } from 'react';
import {
  ArrowLeft,
  BookmarkSimple,
  GithubLogo,
  List,
  MagnifyingGlass,
  Shuffle,
  X,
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

const PORTAL_TABS: { id: PortalTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'vault', label: 'Write-Ups' },
  { id: 'breach-news', label: 'Breach Live' },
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

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/[0.07] bg-[#09090B]/80 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onSelectTab('home');
            }}
            className="group flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <div className="w-8 h-8 rounded-lg border border-white/[0.1] bg-white/[0.04] group-hover:border-white/[0.2] flex items-center justify-center transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <img
                src="/logo-h-monogram.png"
                alt="HUNTERS"
                className="h-5 w-5 object-contain brightness-125"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono-code text-xs font-semibold tracking-wider text-zinc-100">
                HUNTERS
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 font-mono-code text-[10px] text-emerald-400/90 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                archive
              </span>
            </div>
          </button>

          {isReaderMode ? (
            <div className="hidden md:flex items-center gap-2.5 min-w-0 pl-3 border-l border-white/[0.08]">
              <button
                type="button"
                onClick={onBackFromReader}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] hover:bg-white/[0.09] px-3 py-1.5 text-xs text-zinc-200 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft size={12} weight="light" />
                <span>Kembali</span>
              </button>
              {activeReaderTitle && (
                <span className="truncate font-mono-code text-xs text-zinc-400 max-w-[280px]">
                  {activeReaderTitle}
                </span>
              )}
            </div>
          ) : (
            <nav
              aria-label="Navigasi Utama"
              className="hidden lg:flex items-center gap-0.5 rounded-xl border border-white/[0.07] bg-white/[0.025] p-1"
            >
              {PORTAL_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-white/[0.11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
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
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/[0.16] px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-all cursor-pointer"
            title="Pencarian Global (Ctrl+K)"
          >
            <MagnifyingGlass size={14} weight="light" />
            <span className="hidden sm:inline">Cari cepat...</span>
            <kbd className="hidden md:inline rounded border border-white/[0.1] bg-[#09090B] px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400">
              Ctrl K
            </kbd>
          </button>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            title="Repository GitHub HUNTERS"
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.09] text-zinc-300 hover:text-white transition-colors"
          >
            <GithubLogo size={15} weight="light" />
          </a>

          <button
            type="button"
            onClick={onOpenRandomTopic}
            title="Buka Write-Up Acak"
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <Shuffle size={14} weight="light" />
          </button>

          <button
            type="button"
            onClick={onOpenBookmarks}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] px-3 py-1.5 text-xs text-zinc-200 transition-colors cursor-pointer"
          >
            <BookmarkSimple size={14} weight={bookmarkCount > 0 ? 'fill' : 'light'} />
            <span className="hidden sm:inline">Simpan</span>
            <span className="font-mono-code text-[11px] text-zinc-400">{bookmarkCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.1] bg-white/[0.04] text-zinc-200 cursor-pointer"
          >
            {menuOpen ? <X size={15} weight="light" /> : <List size={15} weight="light" />}
          </button>
        </div>
      </div>

      {/* Modern Mobile Dropdown Menu */}
      {menuOpen && (
        <div className="lg:hidden border-t border-white/[0.08] bg-[#0B0B0F]/95 backdrop-blur-xl px-4 py-3 space-y-1">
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
                className={`w-full text-left rounded-lg px-3.5 py-2.5 text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/[0.1] text-white font-medium'
                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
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

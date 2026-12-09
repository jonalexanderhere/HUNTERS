import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookmarkSimple,
  Books,
  Buildings,
  Fire,
  Flask,
  MagnifyingGlass,
  ShieldCheck,
  ShieldWarning,
  Shuffle,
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

const PORTAL_TABS: { id: PortalTab; label: string; badge: string; index: string }[] = [
  { id: 'payloads', label: 'Payloads', badge: '1.1K', index: '01' },
  { id: 'labs', label: 'Lab PoC', badge: '214', index: '02' },
  { id: 'reports', label: 'Bug Bounty', badge: '15K', index: '03' },
  { id: 'bypasses', label: 'Bypasses', badge: '18', index: '04' },
  { id: 'cves', label: 'CVEs', badge: 'KEV', index: '05' },
  { id: 'programs', label: 'Programs', badge: '430', index: '06' },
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
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <header className="no-print fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-7xl">
        <nav
          aria-label="HUNTERS Research & Write-Up Command Island"
          className="flex items-center justify-between gap-2 rounded-full bg-[#08080C]/82 backdrop-blur-2xl ring-1 ring-white/[0.12] px-2.5 py-2 shadow-[0_24px_70px_rgba(0,0,0,0.72)]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onSelectTab('payloads')}
              className="flex items-center gap-2.5 pl-2.5 pr-3 py-1 rounded-full hover:bg-white/[0.05] transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer shrink-0"
            >
              <img
                src="/logo-h-monogram.png"
                alt="HUNTERS Monogram"
                className="h-7 w-7 object-contain brightness-125 saturate-115"
              />
              <span className="hidden sm:inline-block h-4 w-px bg-white/10" />
              <span className="font-mono-code text-[11px] tracking-[0.2em] text-zinc-100 whitespace-nowrap">
                HUNTERS <span className="text-rose-400">//</span> ARCHIVE
              </span>
            </button>

            {isReaderMode && (
              <div className="hidden md:flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onBackFromReader}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] ring-1 ring-white/[0.1] px-3 py-1 text-xs text-zinc-200 transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft size={13} weight="light" />
                  <span>Kembali</span>
                </button>
                {activeReaderTitle && (
                  <span className="truncate font-mono-code text-xs text-zinc-400 max-w-[160px] xl:max-w-[240px]">
                    / {activeReaderTitle}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 6 Unified Collections Pill Switcher */}
          <div className="hidden xl:flex items-center gap-1 rounded-full bg-white/[0.025] ring-1 ring-white/[0.06] p-1">
            {PORTAL_TABS.map((tab) => {
              const active = !isReaderMode && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                    active
                      ? 'bg-[#F4F4F0] text-[#050505] font-semibold shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 font-mono-code text-[10px] ${
                      active
                        ? 'bg-[#050505]/12 text-[#050505]'
                        : tab.id === 'labs'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-white/[0.06] text-zinc-400'
                    }`}
                  >
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.055] hover:bg-white/[0.11] ring-1 ring-white/[0.11] px-3.5 py-1.5 text-xs text-zinc-200 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer"
              title="Pencarian Global Lintas Koleksi (Ctrl+K)"
            >
              <MagnifyingGlass size={14} weight="light" className="text-rose-400" />
              <span className="hidden sm:inline text-zinc-300">Spotlight</span>
              <kbd className="hidden md:inline-block rounded-md bg-black/50 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400 ring-1 ring-white/10">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onOpenRandomTopic}
              title="Buka Write-Up & PoC Acak"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.09] text-zinc-300 hover:text-white transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.96] cursor-pointer"
            >
              <Shuffle size={15} weight="light" />
            </button>

            <button
              type="button"
              onClick={onOpenBookmarks}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F0] hover:bg-white text-[#050505] pl-3.5 pr-2 py-1.5 text-xs font-semibold transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer"
            >
              <BookmarkSimple size={14} weight="fill" />
              <span className="hidden md:inline">Tersimpan</span>
              <span className="inline-flex items-center justify-center min-w-5 h-5 rounded-full bg-[#050505]/12 px-1.5 font-mono-code text-[10px] font-bold">
                {bookmarkCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menuOpen}
              className="xl:hidden relative w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] flex items-center justify-center cursor-pointer transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
            >
              <span
                className={`absolute w-4 h-[1.5px] bg-zinc-100 rounded-full transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  menuOpen ? 'rotate-45 translate-y-0' : '-translate-y-[3.5px]'
                }`}
              />
              <span
                className={`absolute w-4 h-[1.5px] bg-zinc-100 rounded-full transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  menuOpen ? '-rotate-45 translate-y-0' : 'translate-y-[3.5px]'
                }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Full-Screen Staggered Glass Command Overlay */}
      <div
        aria-hidden={!menuOpen}
        className={`no-print fixed inset-0 z-40 bg-[#040406]/92 backdrop-blur-3xl transition-opacity duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] xl:hidden ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="mx-auto max-w-3xl h-full px-6 pt-28 pb-12 flex flex-col justify-between overflow-y-auto">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-zinc-500 mb-6">
              DIREKTORI 6 KOLEKSI WRITE-UP &amp; POC
            </p>
            <div className="space-y-2">
              {[
                {
                  id: 'payloads' as const,
                  label: 'Payloads & Techniques',
                  sub: '64 Modul · 1.123 Bab Write-Up',
                  icon: <Books size={22} weight="light" className="text-rose-400" />,
                },
                {
                  id: 'labs' as const,
                  label: 'Research Lab Write-Ups & PoC',
                  sub: '214 Full PoC Articles + 6.421 Community WU',
                  icon: <Flask size={22} weight="light" className="text-emerald-300" />,
                },
                {
                  id: 'reports' as const,
                  label: 'Disclosed Bug Bounty Reports',
                  sub: '18 Kelas · 2.552 Laporan · 431 Full WU',
                  icon: <ShieldWarning size={22} weight="light" className="text-amber-300" />,
                },
                {
                  id: 'bypasses' as const,
                  label: 'The Bypass Library',
                  sub: '18 Proteksi · 2.194 Studi Kasus Bypass',
                  icon: <ShieldCheck size={22} weight="light" className="text-sky-300" />,
                },
                {
                  id: 'cves' as const,
                  label: 'CVE Library & Detection Checks',
                  sub: 'CISA KEV · EPSS · Request Verifikasi',
                  icon: <Fire size={22} weight="light" className="text-rose-300" />,
                },
                {
                  id: 'programs' as const,
                  label: '430 Programs & Attack Surface',
                  sub: 'Profil Bounty & Sampel Subdomain',
                  icon: <Buildings size={22} weight="light" className="text-violet-300" />,
                },
              ].map((item, idx) => (
                <div key={item.id} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSelectTab(item.id);
                    }}
                    style={{
                      transitionDelay: menuOpen ? `${70 + idx * 45}ms` : '0ms',
                    }}
                    className={`w-full flex items-center justify-between py-3.5 border-b border-white/[0.07] text-left group cursor-pointer transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                      menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                    }`}
                  >
                    <div>
                      <span className="font-display text-2xl sm:text-3xl font-medium text-zinc-100 group-hover:text-rose-200 transition-colors block">
                        {item.label}
                      </span>
                      <span className="font-mono-code text-xs text-zinc-500">
                        {item.sub}
                      </span>
                    </div>
                    {item.icon}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

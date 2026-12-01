import { useEffect, useState } from 'react';
import { ArrowUpRight, Export, HardDrives, LockKeyOpen, Printer, SignOut } from '@phosphor-icons/react';
import type { AuthSession } from '../../types/report';

interface FluidIslandNavProps {
  currentUser: AuthSession | null;
  onExportMarkdown: () => void;
  onPrintReport: () => void;
  onOpenDashboard: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const NAV_LINKS = [
  { id: 'overview', label: 'Overview', index: '01' },
  { id: 'risk-targets', label: 'Risk Targets', index: '02' },
  { id: 'scope', label: 'Scope', index: '03' },
  { id: 'findings', label: 'Findings', index: '04' },
  { id: 'hunters', label: 'Hunters', index: '05' },
];

export function FluidIslandNav({
  currentUser,
  onExportMarkdown,
  onPrintReport,
  onOpenDashboard,
  onOpenLogin,
  onLogout,
}: FluidIslandNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState('overview');

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (sections.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.01 }
    );

    for (const sec of sections) observer.observe(sec);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <header className="no-print fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-max">
        <nav
          aria-label="HUNTERS Report Navigation"
          className="flex items-center justify-between gap-2 md:gap-4 rounded-full bg-[#0A0A0D]/80 backdrop-blur-2xl ring-1 ring-white/[0.12] px-2.5 py-2 shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
        >
          <a
            href="#top"
            className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full hover:bg-white/[0.04] transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
          >
            <img
              src="/logo-h-monogram.png"
              alt="HUNTERS H Monogram"
              className="h-7 w-7 object-contain brightness-125 saturate-115"
            />
            <span className="hidden sm:inline-block h-4 w-px bg-white/10" />
            <span className="font-mono-code text-[11px] tracking-[0.2em] text-zinc-200 whitespace-nowrap">
              HUNTERS
            </span>
          </a>

          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const isActive = activeId === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-[background-color,color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                    isActive
                      ? 'bg-white/[0.1] text-white'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {currentUser && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] ring-1 ring-white/[0.08] px-3 py-1.5 font-mono-code text-[11px] text-zinc-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {currentUser.positionTier === 'Leader' ? 'LDR' : 'MGT'} · {currentUser.hunter}
              </span>
            )}

            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F0] hover:bg-white text-[#050505] px-3.5 py-1.5 text-xs font-semibold transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer"
            >
              <HardDrives size={14} weight="light" />
              <span>Dashboard</span>
              <ArrowUpRight size={12} weight="light" />
            </button>

            <button
              type="button"
              onClick={onExportMarkdown}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] px-3.5 py-1.5 text-xs font-medium text-zinc-100 transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer"
            >
              <Export size={14} weight="light" />
              <span>Export</span>
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={onLogout}
                title={`Sign out (${currentUser.hunter})`}
                aria-label={`Sign out (${currentUser.hunter})`}
                className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-rose-500/20 ring-1 ring-white/[0.08] hover:ring-rose-500/35 flex items-center justify-center text-zinc-300 hover:text-rose-200 transition-colors duration-300 cursor-pointer"
              >
                <SignOut size={15} weight="light" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                title="Operator Login"
                aria-label="Operator Login"
                className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.12] ring-1 ring-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-white transition-colors duration-300 cursor-pointer"
              >
                <LockKeyOpen size={15} weight="light" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={menuOpen}
              className="relative w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] flex items-center justify-center cursor-pointer transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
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

      {/* Full-Screen Staggered Command Overlay */}
      <div
        aria-hidden={!menuOpen}
        className={`no-print fixed inset-0 z-40 bg-[#050505]/92 backdrop-blur-3xl transition-opacity duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="mx-auto max-w-4xl h-full px-6 pt-28 pb-12 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="mb-6 flex items-center gap-3">
              <img
                src="/logo-hunters.webp"
                alt="HUNTERS by PhoenixCysec"
                className="h-9 w-auto object-contain brightness-150 saturate-125 mix-blend-lighten"
              />
              <span className="h-4 w-px bg-white/10" />
              <p className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-zinc-500">
                REPORT DIRECTORY
              </p>
            </div>
            <div className="space-y-3">
              {NAV_LINKS.map((link, idx) => (
                <div key={link.id} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    style={{
                      transitionDelay: menuOpen ? `${80 + idx * 55}ms` : '0ms',
                    }}
                    className={`w-full flex items-baseline justify-between py-3 border-b border-white/[0.06] text-left group cursor-pointer transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                      menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'
                    }`}
                  >
                    <span className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-zinc-200 group-hover:text-white transition-colors duration-300">
                      {link.label}
                    </span>
                    <span className="font-mono-code text-xs text-zinc-500 group-hover:text-rose-400 transition-colors duration-300">
                      /{link.index}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{ transitionDelay: menuOpen ? '360ms' : '0ms' }}
            className={`pt-8 flex flex-wrap items-center justify-between gap-4 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
            }`}
          >
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenDashboard();
                }}
                className="inline-flex items-center gap-2 rounded-full bg-white text-[#050505] px-5 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <HardDrives size={14} weight="light" />
                <span>Open Hunters Dashboard</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExportMarkdown();
                }}
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] ring-1 ring-white/[0.12] text-zinc-100 px-5 py-2.5 text-xs font-medium cursor-pointer"
              >
                <Export size={14} weight="light" />
                <span>Export Advisory (.md)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onPrintReport();
                }}
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] ring-1 ring-white/[0.12] text-zinc-100 px-5 py-2.5 text-xs font-medium cursor-pointer"
              >
                <Printer size={14} weight="light" />
                <span>Print PDF</span>
              </button>
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-rose-500/15 ring-1 ring-rose-500/30 text-rose-200 px-5 py-2.5 text-xs font-medium cursor-pointer"
                >
                  <SignOut size={14} weight="light" />
                  <span>Sign Out ({currentUser.hunter})</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenLogin();
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] ring-1 ring-white/[0.12] text-zinc-100 px-5 py-2.5 text-xs font-medium cursor-pointer"
                >
                  <LockKeyOpen size={14} weight="light" />
                  <span>Operator Login</span>
                </button>
              )}
            </div>
            <span className="font-mono-code text-[11px] text-zinc-500">
              UNIT: GHZR · Vroo · Wony
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

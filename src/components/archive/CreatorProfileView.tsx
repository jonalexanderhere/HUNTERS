import {
  ArrowLeft,
  ArrowUpRight,
  Code,
  Cpu,
  Database,
  FlagBanner,
  GithubLogo,
  ShieldCheck,
  TerminalWindow,
  Wrench,
} from '@phosphor-icons/react';
import { GITHUB_REPO_URL } from '../../lib/archiveApi';
import type {
  BountyDirectoryBundle,
  CveLibraryBundle,
  PortalTab,
  ToolsDirectoryBundle,
  VaultManifest,
} from '../../types/archive';

interface CreatorProfileViewProps {
  manifest: VaultManifest | null;
  cveBundle: CveLibraryBundle | null;
  bountyDirectory: BountyDirectoryBundle | null;
  toolsBundle: ToolsDirectoryBundle | null;
  onNavigateTab: (tab: PortalTab) => void;
  onOpenCtf: () => void;
  onOpenBountySources: () => void;
}

export function CreatorProfileView({
  manifest,
  cveBundle,
  bountyDirectory,
  toolsBundle,
  onNavigateTab,
  onOpenCtf,
  onOpenBountySources,
}: CreatorProfileViewProps) {
  const stats = [
    {
      label: 'Write-Up Unik (0 Duplikat)',
      value: (manifest?.totalWriteups ?? 25318).toLocaleString('id-ID'),
      accent: 'text-white',
    },
    {
      label: 'Penjelasan Full In-App',
      value: (manifest?.fullOfflineCount ?? 10419).toLocaleString('id-ID'),
      accent: 'text-emerald-300',
    },
    {
      label: 'CTF Write-Ups (2014–2026)',
      value: (manifest?.ctfFullCount ?? 2722).toLocaleString('id-ID'),
      accent: 'text-violet-300',
    },
    {
      label: 'Security & Pentest Tools',
      value: (toolsBundle?.totalTools ?? 5322).toLocaleString('id-ID'),
      accent: 'text-sky-300',
    },
    {
      label: 'Database CVE KEV & EPSS',
      value: (cveBundle?.cves.length ?? 1834).toLocaleString('id-ID'),
      accent: 'text-rose-300',
    },
    {
      label: 'Program Bug Bounty Aktif',
      value: (bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID'),
      accent: 'text-amber-200',
    },
  ];

  const pillars = [
    {
      icon: Database,
      title: 'Full In-App Technical Depth',
      body: 'Dirancang agar peneliti keamanan dan pelajar tidak perlu berpindah-pindah tab ke tautan mati. Ribuan laporan HackerOne, artikel Medium 2026, berita breach realtime, write-up lomba CTF, kode PoC, hingga tangkapan layar tersaji utuh langsung di pembaca lokal.',
    },
    {
      icon: ShieldCheck,
      title: 'Zero-Duplicate Multi-Source Engine',
      body: 'Pipeline agregasi Python melakukan kanonikalisasi URL, deduplikasi lintas sumber, sanitasi token contoh, dan sharding deterministik agar puluhan ribu data tetap ringan dan instan.',
    },
    {
      icon: TerminalWindow,
      title: 'Simple Comfortable Reading UI',
      body: 'Antarmuka dibangun secara minimalis dengan tipografi baca 70ch, pengatur ukuran teks A-/A/A+, dan navigasi bersih agar fokus tetap 100% pada teknik eksploitasi, berita insiden, dan metodologi riset nyata.',
    },
  ];

  return (
    <div className="min-h-[100dvh] pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-14 space-y-12">
        {/* Profile Header Card with Real Portrait */}
        <section className="rounded-2xl border border-white/[0.075] bg-[#101014] p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8">
            <div className="relative shrink-0 self-start sm:self-center">
              <img
                src="/creator-naura.jpg"
                alt="Naura Ghifari Azhar"
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover object-[50%_58%] border border-white/[0.15]"
              />
              <span
                className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 ring-4 ring-[#101014]"
                title="Active"
              />
            </div>

            <div className="space-y-3 min-w-0">
              <p className="font-mono-code text-xs uppercase tracking-[0.14em] text-emerald-400">
                Creator &amp; Platform Architect · HUNTERS Archive
              </p>

              <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white">
                Naura Ghifari Azhar
              </h1>

              <p className="text-sm sm:text-base text-zinc-400 leading-[1.75] max-w-2xl">
                Pembuat dan arsitek di balik platform{' '}
                <strong className="text-zinc-100 font-medium">HUNTERS // Security Archive</strong> —
                pustaka riset keamanan siber terpadu yang menyatukan ribuan write-up bug bounty &amp;
                Medium 2026, berita breach realtime Dunia &amp; Indonesia, direktori 279 CSIRT
                Indonesia, ribuan CTF &amp; 5.300+ security tools, serta intelijen CISA KEV/EPSS.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-white/[0.07] flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateTab('vault')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 px-4 py-2 text-xs font-medium transition-colors cursor-pointer"
            >
              <span>Jelajahi Write-Ups</span>
              <ArrowUpRight size={13} weight="light" />
            </button>
            <button
              type="button"
              onClick={onOpenCtf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#09090B] hover:border-white/[0.2] px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
            >
              <FlagBanner size={13} weight="light" />
              <span>CTF 2026</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('tools')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#09090B] hover:border-white/[0.2] px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
            >
              <Wrench size={13} weight="light" />
              <span>{(toolsBundle?.totalTools ?? 5322).toLocaleString('id-ID')} Tools</span>
            </button>
            <button
              type="button"
              onClick={onOpenBountySources}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#09090B] hover:border-white/[0.2] px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
            >
              <span>Bounty &amp; CSIRT</span>
              <ArrowUpRight size={13} weight="light" />
            </button>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#09090B] hover:border-white/[0.2] px-3.5 py-2 text-xs text-zinc-200 transition-colors"
            >
              <GithubLogo size={14} weight="light" />
              <span>GitHub Repo</span>
            </a>
          </div>
        </section>

        {/* Archive Metrics */}
        <section className="space-y-4">
          <h2 className="font-mono-code text-xs uppercase tracking-[0.14em] text-zinc-500">
            Skala Pustaka Terindeks
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-white/[0.075] bg-[#101014] p-5 space-y-1"
              >
                <p className={`font-display text-2xl sm:text-3xl font-medium tabular-nums ${s.accent}`}>
                  {s.value}
                </p>
                <p className="font-mono-code text-xs text-zinc-400">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pillars */}
        <section className="space-y-4">
          <h2 className="font-mono-code text-xs uppercase tracking-[0.14em] text-zinc-500">
            Prinsip Desain &amp; Kurasi
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="rounded-xl border border-white/[0.075] bg-[#101014] p-6 space-y-3"
                >
                  <Icon size={20} weight="light" className="text-emerald-400" />
                  <h3 className="font-display text-lg font-medium text-white">{p.title}</h3>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{p.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Architecture & Pipeline */}
        <section className="rounded-2xl border border-white/[0.075] bg-[#101014] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-white/[0.07]">
            <Cpu size={18} weight="light" className="text-zinc-300" />
            <h2 className="font-display text-lg font-medium text-white">
              Arsitektur &amp; Pipeline Data
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs sm:text-sm text-zinc-400">
            <div className="space-y-2.5">
              <p className="font-mono-code text-xs text-zinc-200 flex items-center gap-2">
                <Code size={14} weight="light" className="text-emerald-400" />
                Frontend &amp; Realtime Reader
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed">
                <li>• React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4</li>
                <li>• Realtime Full-Text News Reader + Dual Live Hydrator + Lightbox</li>
                <li>• Unified Reader Comfort (A- / A / A+) &amp; Reading Progress Bar</li>
                <li>• Global Command Palette (⌘K) &amp; Sharded Lazy Loading</li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono-code text-xs text-zinc-200 flex items-center gap-2">
                <Database size={14} weight="light" className="text-sky-300" />
                Multi-Source Aggregation
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed">
                <li>• LampungCySec, Medium Full 2026, HexBrain, HackerOne, PentesterLand</li>
                <li>• 2.722 CTF Write-Ups dari 32 repositori kompetisi (2014–2026)</li>
                <li>• 5.322+ Security Tools dari 28 daftar kurasi &amp; BugBountyDirectory</li>
                <li>• 279 CSIRT Indonesia + 1.834 CISA KEV/EPSS CVE + 1.158 Bounty</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Closing */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <p className="text-xs sm:text-sm text-zinc-400">
            Dirancang, dibangun, dan dikurasi oleh{' '}
            <strong className="text-white font-medium">Naura Ghifari Azhar</strong>.
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('home')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#101014] hover:border-white/[0.2] px-4 py-2 text-xs text-zinc-200 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <ArrowLeft size={13} weight="light" />
            <span>Kembali ke Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}

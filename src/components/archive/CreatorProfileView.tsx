import {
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
      value: (manifest?.totalWriteups ?? 24500).toLocaleString('id-ID'),
      accent: 'text-white',
    },
    {
      label: 'Penjelasan Full In-App',
      value: (manifest?.fullOfflineCount ?? 9500).toLocaleString('id-ID'),
      accent: 'text-emerald-400',
    },
    {
      label: 'CTF Competition Write-Ups',
      value: (manifest?.ctfFullCount ?? 2200).toLocaleString('id-ID'),
      accent: 'text-violet-300',
    },
    {
      label: 'Security & Pentest Tools',
      value: (toolsBundle?.totalTools ?? 3116).toLocaleString('id-ID'),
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
      accent: 'text-emerald-300 border-emerald-500/25 bg-emerald-500/10',
      title: 'Full In-App Technical Depth',
      body: 'Dirancang agar peneliti keamanan dan pelajar tidak perlu berpindah-pindah tab ke tautan mati. Ribuan laporan HackerOne, artikel riset, write-up lomba CTF, kode PoC, hingga tangkapan layar tersaji utuh langsung di pembaca lokal.',
    },
    {
      icon: ShieldCheck,
      accent: 'text-sky-300 border-sky-500/25 bg-sky-500/10',
      title: 'Zero-Duplicate Multi-Source Engine',
      body: 'Pipeline agregasi Python melakukan kanonikalisasi URL, penggabungan metadata lintas sumber, sanitasi token sensitif, dan sharding deterministik agar puluhan ribu data tetap ringan diakses dan 0 duplikat.',
    },
    {
      icon: TerminalWindow,
      accent: 'text-violet-300 border-violet-500/25 bg-violet-500/10',
      title: 'Modern Editorial Research UI',
      body: 'Antarmuka dibangun dengan disiplin tipografi gelap modern, permukaan kaca ber-elevasi, lebar baca 74ch, dan navigasi instan supaya fokus tertuju 100% pada teknik eksploitasi, payload, dan metodologi nyata.',
    },
  ];

  return (
    <div className="pb-24 space-y-12">
      {/* Modern Profile Hero */}
      <section className="border-b border-white/[0.07] bg-dot-grid hero-horizon">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-12 pb-12">
          <div className="modern-panel rounded-2xl p-6 sm:p-10 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-white/[0.16] bg-gradient-to-br from-zinc-900 via-[#0C0C0F] to-zinc-950 flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                <span className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  NGA
                </span>
                <span className="absolute -bottom-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-400 border-2 border-[#09090B]" />
              </div>

              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-emerald-300 uppercase tracking-wider">
                    Creator &amp; Platform Architect
                  </span>
                  <span className="rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-0.5 text-zinc-400">
                    HUNTERS // Security Archive
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">
                  Naura Ghifari Azhar
                </h1>

                <p className="text-sm sm:text-[15px] text-zinc-400 leading-relaxed max-w-2xl">
                  Pembuat dan arsitek di balik platform{' '}
                  <strong className="text-zinc-100 font-medium">HUNTERS // Write-Up Archive</strong> —
                  sebuah pustaka riset keamanan siber terpadu yang menyatukan ribuan write-up bug
                  bounty, pembahasan lomba CTF, ribuan security tools, database CVE KEV/EPSS, serta
                  direktori program bounty global dalam satu pengalaman modern.
                </p>
              </div>
            </div>

            <div className="pt-5 border-t border-white/[0.07] flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateTab('vault')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Jelajahi Write-Ups</span>
                <ArrowUpRight size={14} />
              </button>
              <button
                type="button"
                onClick={onOpenCtf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                <FlagBanner size={14} className="text-violet-300" />
                <span>CTF Write-Ups</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('tools')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                <Wrench size={14} className="text-sky-300" />
                <span>Security Tools</span>
              </button>
              <button
                type="button"
                onClick={onOpenBountySources}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                <span>Sumber Bug Bounty</span>
                <ArrowUpRight size={14} />
              </button>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] hover:bg-white/[0.12] px-3.5 py-2 text-xs text-zinc-100 transition-colors"
              >
                <GithubLogo size={14} />
                <span>GitHub Repo</span>
                <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-10">
        {/* Live Archive Contribution Metrics */}
        <div className="space-y-3">
          <p className="font-mono-code text-[11px] uppercase tracking-widest text-zinc-500">
            SKALA PUSTAKA YANG DIKURASI DI PLATFORM INI
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {stats.map((s) => (
              <div key={s.label} className="modern-panel modern-card rounded-xl p-4 sm:p-5 space-y-1">
                <p className={`font-display text-2xl sm:text-3xl font-semibold tabular-nums ${s.accent}`}>
                  {s.value}
                </p>
                <p className="font-mono-code text-[11px] text-zinc-400">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Engineering & Curation Pillars */}
        <div className="space-y-3">
          <p className="font-mono-code text-[11px] uppercase tracking-widest text-zinc-500">
            PRINSIP DESAIN &amp; KURASI
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="modern-panel modern-card rounded-xl p-5 space-y-3">
                  <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${p.accent}`}>
                    <Icon size={19} weight="light" />
                  </div>
                  <h2 className="font-display text-base font-semibold text-white">{p.title}</h2>
                  <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed">{p.body}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Architecture & Tech Stack */}
        <div className="modern-panel rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-white/[0.07]">
            <Cpu size={17} weight="light" className="text-sky-300" />
            <h2 className="font-display text-lg font-semibold text-white">
              Arsitektur &amp; Teknologi Website
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs sm:text-sm text-zinc-400">
            <div className="space-y-2.5">
              <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
                <Code size={13} className="text-emerald-400" />
                Frontend &amp; Reader Engine
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed">
                <li>• React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4</li>
                <li>• Semantic Block Reader &amp; Markdown Engine dengan Lightbox Foto</li>
                <li>• Command Palette Global (`Ctrl+K`) &amp; Local Bookmarks Persistence</li>
                <li>• Sharded Lazy Loading untuk puluhan ribu write-up &amp; ribuan tools</li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
                <Database size={13} className="text-violet-300" />
                Data &amp; Deduplication Pipeline
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed">
                <li>• LampungCySec, HexBrain Open Data, HackerOne, PentesterLand, GitHub</li>
                <li>• Ribuan CTF Write-Ups dari 19 repositori kompetisi dunia</li>
                <li>• Ribuan Tools dari BugBountyDirectory + 7 Awesome Security Lists</li>
                <li>• Intelijen CISA KEV + FIRST.org EPSS + Canonical Deduplication</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Closing Signature */}
        <div className="modern-panel rounded-xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-mono-code text-[10px] uppercase tracking-widest text-emerald-400">
              CREDIT PENGEMBANG
            </p>
            <p className="mt-1 text-sm text-zinc-300">
              Dirancang, dibangun, dan dikurasi oleh{' '}
              <strong className="text-white font-semibold">Naura Ghifari Azhar</strong> untuk
              komunitas riset keamanan, bug bounty hunter, dan pemain CTF.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('home')}
            className="rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] px-4 py-2 font-mono-code text-xs text-zinc-200 transition-colors cursor-pointer shrink-0"
          >
            ← Kembali ke Home
          </button>
        </div>
      </div>
    </div>
  );
}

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
import { BezelCard, EyebrowPill, IslandButton, Reveal } from '../ui/VanguardPrimitives';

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
      span: 'lg:col-span-7',
      icon: Database,
      accent: 'text-emerald-300 bg-emerald-500/10 ring-emerald-400/25',
      title: 'Full In-App Technical Depth',
      body: 'Dirancang agar peneliti keamanan dan pelajar tidak perlu berpindah-pindah tab ke tautan mati. Ribuan laporan HackerOne, artikel Medium 2026, berita breach realtime, write-up lomba CTF, kode PoC, hingga tangkapan layar tersaji utuh langsung di pembaca lokal.',
    },
    {
      span: 'lg:col-span-5',
      icon: ShieldCheck,
      accent: 'text-sky-300 bg-sky-500/10 ring-sky-400/25',
      title: 'Zero-Duplicate Multi-Source Engine',
      body: 'Pipeline agregasi Python melakukan kanonikalisasi URL, deduplikasi lintas sumber, sanitasi token contoh, dan sharding deterministik agar puluhan ribu data tetap ringan dan instan.',
    },
    {
      span: 'lg:col-span-12',
      icon: TerminalWindow,
      accent: 'text-violet-300 bg-violet-500/10 ring-violet-400/25',
      title: 'Vanguard Obsidian Research Architecture',
      body: 'Antarmuka dibangun dengan disiplin Double-Bezel obsidian, ruang napas tipografi editorial (68ch), koreografi transisi fisika pegas, dan navigasi pulau mengambang agar fokus tetap 100% pada teknik eksploitasi, berita insiden, dan metodologi riset nyata.',
    },
  ];

  return (
    <div className="min-h-[100dvh] pb-28">
      {/* Profile Hero */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-12 sm:pt-20 pb-16">
        <Reveal>
          <BezelCard size="lg" innerClassName="p-7 sm:p-12 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-7">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white/[0.05] ring-1 ring-white/[0.15] flex items-center justify-center shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]">
                <span className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-white">
                  NGA
                </span>
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 ring-4 ring-[#0B0B0F]" />
              </div>

              <div className="space-y-3 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <EyebrowPill tone="emerald" pulse>
                    Creator &amp; Platform Architect
                  </EyebrowPill>
                  <EyebrowPill tone="neutral">HUNTERS // Archive</EyebrowPill>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-white">
                  Naura Ghifari Azhar
                </h1>

                <p className="text-sm sm:text-[15px] text-zinc-400 leading-[1.75] max-w-2xl">
                  Pembuat dan arsitek di balik platform{' '}
                  <strong className="text-zinc-100 font-medium">HUNTERS // Security Archive</strong> —
                  pustaka riset keamanan siber terpadu yang menyatukan ribuan write-up bug bounty &amp;
                  Medium 2026, berita breach realtime Dunia &amp; Indonesia, direktori 279 CSIRT
                  Indonesia, ribuan CTF &amp; security tools, serta intelijen CISA KEV/EPSS.
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-white/[0.06] flex flex-wrap items-center gap-3">
              <IslandButton variant="primary" onClick={() => onNavigateTab('vault')}>
                Jelajahi Write-Ups
              </IslandButton>
              <IslandButton
                variant="secondary"
                onClick={onOpenCtf}
                icon={<FlagBanner size={14} weight="light" />}
              >
                CTF 2026
              </IslandButton>
              <IslandButton
                variant="secondary"
                onClick={() => onNavigateTab('tools')}
                icon={<Wrench size={14} weight="light" />}
              >
                3.100+ Tools
              </IslandButton>
              <IslandButton
                variant="secondary"
                onClick={onOpenBountySources}
                icon={<ArrowUpRight size={14} weight="light" />}
              >
                Bounty &amp; CSIRT
              </IslandButton>
              <IslandButton
                variant="secondary"
                href={GITHUB_REPO_URL}
                icon={<GithubLogo size={14} weight="light" />}
              >
                GitHub Repo
              </IslandButton>
            </div>
          </BezelCard>
        </Reveal>
      </section>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-20">
        {/* Live Archive Contribution Metrics */}
        <section className="space-y-6">
          <Reveal>
            <EyebrowPill tone="neutral">Skala Pustaka Terindeks</EyebrowPill>
          </Reveal>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
            {stats.map((s, idx) => (
              <Reveal key={s.label} delayMs={idx * 40}>
                <BezelCard size="md" interactive innerClassName="p-5 sm:p-6 space-y-1.5">
                  <p className={`font-display text-3xl sm:text-4xl font-medium tabular-nums ${s.accent}`}>
                    {s.value}
                  </p>
                  <p className="font-mono-code text-[11px] text-zinc-400">{s.label}</p>
                </BezelCard>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Asymmetrical Engineering & Curation Pillars */}
        <section className="space-y-6">
          <Reveal>
            <EyebrowPill tone="emerald">Prinsip Desain &amp; Kurasi</EyebrowPill>
          </Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {pillars.map((p, idx) => {
              const Icon = p.icon;
              return (
                <Reveal key={p.title} delayMs={idx * 55} className={p.span}>
                  <BezelCard size="lg" interactive innerClassName="p-6 sm:p-8 space-y-4">
                    <div
                      className={`w-11 h-11 rounded-2xl ring-1 flex items-center justify-center ${p.accent}`}
                    >
                      <Icon size={20} weight="light" />
                    </div>
                    <h2 className="font-display text-xl font-medium tracking-[-0.02em] text-white">
                      {p.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-400 leading-[1.75]">{p.body}</p>
                  </BezelCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Architecture & Tech Stack */}
        <Reveal>
          <BezelCard size="lg" innerClassName="p-7 sm:p-10 space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-white/[0.06]">
              <Cpu size={18} weight="light" className="text-sky-300" />
              <h2 className="font-display text-xl font-medium tracking-[-0.02em] text-white">
                Arsitektur &amp; Pipeline Data
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs sm:text-sm text-zinc-400">
              <div className="space-y-3">
                <p className="font-mono-code text-[11px] uppercase tracking-[0.16em] text-zinc-200 flex items-center gap-2">
                  <Code size={14} weight="light" className="text-emerald-400" />
                  Frontend &amp; Realtime Reader
                </p>
                <ul className="space-y-2 text-xs leading-relaxed">
                  <li>• React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4</li>
                  <li>• In-App Full News Reader + Live RSS &amp; RansomWatch Polling</li>
                  <li>• Semantic Block Reader, Markdown Engine &amp; Image Lightbox</li>
                  <li>• Global Command Palette (⌘K) &amp; Sharded Lazy Loading</li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-mono-code text-[11px] uppercase tracking-[0.16em] text-zinc-200 flex items-center gap-2">
                  <Database size={14} weight="light" className="text-violet-300" />
                  Multi-Source Aggregation
                </p>
                <ul className="space-y-2 text-xs leading-relaxed">
                  <li>• LampungCySec, Medium Full 2026, HexBrain, HackerOne, PentesterLand</li>
                  <li>• 2.722 CTF Write-Ups dari 32 repositori kompetisi (2014–2026)</li>
                  <li>• 279 CSIRT Indonesia (Email Resmi, PGP Key, Sertifikat Apresiasi)</li>
                  <li>• 3.116 Tools + 1.834 CISA KEV/EPSS CVE + 1.158 Program Bounty</li>
                </ul>
              </div>
            </div>
          </BezelCard>
        </Reveal>

        {/* Closing Signature */}
        <Reveal>
          <BezelCard size="md" innerClassName="px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-emerald-400">
                CREDIT PENGEMBANG
              </p>
              <p className="text-sm text-zinc-300">
                Dirancang, dibangun, dan dikurasi oleh{' '}
                <strong className="text-white font-medium">Naura Ghifari Azhar</strong> untuk
                komunitas riset keamanan, bug bounty hunter, dan pemain CTF.
              </p>
            </div>
            <IslandButton
              variant="secondary"
              onClick={() => onNavigateTab('home')}
              icon={<ArrowLeft size={14} weight="light" />}
              className="shrink-0"
            >
              Kembali ke Home
            </IslandButton>
          </BezelCard>
        </Reveal>
      </div>
    </div>
  );
}

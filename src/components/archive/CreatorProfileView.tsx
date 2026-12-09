import {
  ArrowUpRight,
  Code,
  Cpu,
  Database,
  FlagBanner,
  ShieldCheck,
  TerminalWindow,
  Wrench,
} from '@phosphor-icons/react';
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
      label: 'Write-Up Unik Terdeduplikasi',
      value: (manifest?.totalWriteups ?? 22600).toLocaleString('id-ID'),
    },
    {
      label: 'Penjelasan Full In-App',
      value: (manifest?.fullOfflineCount ?? 5000).toLocaleString('id-ID'),
    },
    {
      label: 'CTF Competition Write-Ups',
      value: (manifest?.ctfFullCount ?? 719).toLocaleString('id-ID'),
    },
    {
      label: 'Database CVE KEV & EPSS',
      value: (cveBundle?.cves.length ?? 1800).toLocaleString('id-ID'),
    },
    {
      label: 'Program Bug Bounty Aktif',
      value: (bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID'),
    },
    {
      label: 'Security & CTF Tools',
      value: (toolsBundle?.totalTools ?? 69).toLocaleString('id-ID'),
    },
  ];

  const pillars = [
    {
      icon: Database,
      title: 'Full In-App Technical Depth',
      body: 'Dirancang agar peneliti keamanan dan pelajar tidak perlu berpindah-pindah tab ke puluhan tautan mati. Ribuan laporan HackerOne, artikel riset, write-up lomba CTF, kode PoC, hingga tangkapan layar tersaji utuh langsung di pembaca lokal.',
    },
    {
      icon: ShieldCheck,
      title: 'Zero-Duplicate Multi-Source Engine',
      body: 'Pipeline agregasi Python melakukan kanonikalisasi URL, penggabungan metadata lintas sumber, sanitasi token sensitif, dan sharding deterministik agar ratusan ribu data tetap ringan diakses dan 0 duplikat.',
    },
    {
      icon: TerminalWindow,
      title: 'Anti-AI-Slop Editorial Interface',
      body: 'Antarmuka dibangun dengan disiplin tipografi editorial gelap (obsidian #09090B, monospaced telemetry, lebar baca 74ch) supaya fokus 100% tertuju pada teknik eksploitasi, payload, dan metodologi nyata.',
    },
  ];

  return (
    <section className="pt-10 pb-24 mx-auto max-w-5xl px-4 sm:px-6 space-y-10">
      {/* Editorial Identity Header */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-6 sm:p-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="w-20 h-20 rounded-lg border border-zinc-700 bg-[#09090B] flex items-center justify-center shrink-0">
            <span className="font-display text-2xl font-semibold tracking-tight text-zinc-100">
              NGA
            </span>
          </div>

          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300 uppercase tracking-wider">
                Creator &amp; Platform Architect
              </span>
              <span className="rounded border border-zinc-800 bg-[#09090B] px-2.5 py-0.5 text-zinc-400">
                HUNTERS // Security Archive
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#FAFAFA]">
              Naura Ghifari Azhar
            </h1>

            <p className="text-sm sm:text-[15px] text-zinc-400 leading-relaxed max-w-2xl">
              Pembuat dan arsitek di balik platform{' '}
              <strong className="text-zinc-200 font-medium">HUNTERS // Write-Up Archive</strong> —
              sebuah pustaka riset keamanan siber terpadu yang menyatukan write-up bug bounty,
              pembahasan lomba CTF, perpustakaan CVE KEV/EPSS, direktori program bounty global,
              serta arsenal tools pentest dalam satu antarmuka cepat tanpa distraksi.
            </p>
          </div>
        </div>

        <div className="pt-5 border-t border-zinc-800 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('vault')}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <span>Jelajahi Write-Ups</span>
            <ArrowUpRight size={14} />
          </button>
          <button
            type="button"
            onClick={onOpenCtf}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3.5 py-2 text-xs text-zinc-200 cursor-pointer"
          >
            <FlagBanner size={14} />
            <span>CTF Write-Ups</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('tools')}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3.5 py-2 text-xs text-zinc-200 cursor-pointer"
          >
            <Wrench size={14} />
            <span>Security Tools</span>
          </button>
          <button
            type="button"
            onClick={onOpenBountySources}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3.5 py-2 text-xs text-zinc-200 cursor-pointer"
          >
            <span>Sumber Bug Bounty</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      {/* Live Archive Contribution Metrics */}
      <div className="space-y-3">
        <p className="font-mono-code text-[11px] uppercase tracking-widest text-zinc-500">
          SKALA PUSTAKA YANG DIKURASI DI PLATFORM INI
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-1"
            >
              <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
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
              <div
                key={p.title}
                className="rounded-lg border border-zinc-800 bg-[#111113] p-5 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-md border border-zinc-800 bg-[#09090B] flex items-center justify-center text-zinc-200">
                  <Icon size={18} weight="light" />
                </div>
                <h2 className="font-display text-base font-semibold text-zinc-100">{p.title}</h2>
                <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed">{p.body}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Architecture & Tech Stack */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
          <Cpu size={16} weight="light" className="text-zinc-300" />
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            Arsitektur &amp; Teknologi Website
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-zinc-400">
          <div className="space-y-2">
            <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Code size={13} />
              Frontend &amp; Reader Engine
            </p>
            <ul className="space-y-1.5 text-xs leading-relaxed">
              <li>• React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4</li>
              <li>• Semantic Block Reader &amp; Markdown Prose Engine dengan Lightbox Gambar</li>
              <li>• Command Palette Global (`Ctrl+K`) &amp; Local Bookmarks Persistence</li>
              <li>• Client-side Sharded Lazy Loading untuk akses instan puluhan ribu data</li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Database size={13} />
              Data &amp; Deduplication Pipeline
            </p>
            <ul className="space-y-1.5 text-xs leading-relaxed">
              <li>• Agregasi LampungCySec, HexBrain Open Data, HackerOne, PentesterLand, GitHub</li>
              <li>• Scraping Write-Up CTF (TCP1P, DownUnderCTF, p4-team, perfectblue)</li>
              <li>• Intelijen CISA KEV + FIRST.org EPSS + BugBountyDirectory + Arkadiyt Feeds</li>
              <li>• Canonical URL Deduplication Engine (0 duplikat internal &amp; lintas sumber)</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Closing Signature */}
      <div className="rounded-lg border border-zinc-800 bg-[#0C0C0E] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-mono-code text-[11px] uppercase tracking-wider text-zinc-500">
            CREDIT PENGEMBANG
          </p>
          <p className="mt-0.5 text-sm text-zinc-200">
            Dirancang, dibangun, dan dikurasi oleh{' '}
            <strong className="text-zinc-50 font-semibold">Naura Ghifari Azhar</strong> untuk
            komunitas riset keamanan, bug bounty hunter, dan pemain CTF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('home')}
          className="rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3.5 py-2 font-mono-code text-xs text-zinc-200 cursor-pointer shrink-0"
        >
          ← Kembali ke Home
        </button>
      </div>
    </section>
  );
}

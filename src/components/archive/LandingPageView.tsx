import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  Fire,
  FlagBanner,
  Image as ImageIcon,
  MagnifyingGlass,
  ShieldWarning,
  Target,
  TerminalWindow,
  UserCircle,
  Wrench,
} from '@phosphor-icons/react';
import type {
  ArchiveCatalog,
  BountyDirectoryBundle,
  CveLibraryBundle,
  LabWriteupSummary,
  PortalTab,
  ToolsDirectoryBundle,
  VaultManifest,
} from '../../types/archive';

interface LandingPageViewProps {
  manifest: VaultManifest | null;
  catalog: ArchiveCatalog | null;
  labArticles: LabWriteupSummary[];
  cveBundle: CveLibraryBundle | null;
  bountyDirectory: BountyDirectoryBundle | null;
  toolsBundle: ToolsDirectoryBundle | null;
  onNavigateTab: (tab: PortalTab) => void;
  onOpenVaultSource: (src: 'lampungcysec' | 'ctf' | 'labs' | 'hackerone' | 'all') => void;
  onOpenBountySources: () => void;
  onOpenLabArticle: (slug: string, shard?: number) => void;
  onOpenSearch: () => void;
}

function FeaturedLabCard({
  article,
  onOpen,
}: {
  article: LabWriteupSummary;
  onOpen: () => void;
}) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group rounded-lg border border-zinc-800 bg-[#111113] hover:border-zinc-700 transition-colors overflow-hidden text-left flex flex-col justify-between cursor-pointer"
    >
      <div>
        {article.coverImage && !imgErr ? (
          <div className="relative h-40 w-full bg-[#09090B] border-b border-zinc-800/80 overflow-hidden">
            <img
              src={article.coverImage}
              alt={article.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100 group-hover:scale-[1.02] transition-all duration-300"
            />
            {(article.imageCount ?? 0) > 0 && (
              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded border border-zinc-700/80 bg-zinc-950/85 px-2 py-0.5 font-mono-code text-[10px] text-zinc-200">
                <ImageIcon size={11} />
                {article.imageCount} foto
              </span>
            )}
          </div>
        ) : (
          <div className="h-28 w-full bg-[#0C0C0E] border-b border-zinc-800/80 p-4 flex items-end justify-between">
            <span className="font-mono-code text-[10px] uppercase tracking-widest text-zinc-500">
              {article.sourceBadge} · RESEARCH LAB
            </span>
            <TerminalWindow size={18} weight="light" className="text-zinc-600" />
          </div>
        )}

        <div className="p-4 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[10px]">
            <span className="rounded border border-zinc-800 bg-[#09090B] px-1.5 py-0.5 text-zinc-300">
              {article.sourceBadge}
            </span>
            {article.codeCount > 0 && (
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300">
                {article.codeCount} PoC
              </span>
            )}
            {article.publishedAt && (
              <span className="text-zinc-500">{article.publishedAt.slice(0, 10)}</span>
            )}
          </div>

          <h3 className="font-display text-sm sm:text-base font-semibold text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
            {article.title}
          </h3>

          <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">{article.excerpt}</p>
        </div>
      </div>

      <div className="px-4 py-2.5 border-t border-zinc-800/80 flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
        <span className="truncate">{article.author}</span>
        <span className="inline-flex items-center gap-1 text-zinc-200 group-hover:translate-x-0.5 transition-transform shrink-0">
          Baca Full
          <ArrowUpRight size={12} />
        </span>
      </div>
    </button>
  );
}

export function LandingPageView({
  manifest,
  catalog,
  labArticles,
  cveBundle,
  bountyDirectory,
  toolsBundle,
  onNavigateTab,
  onOpenVaultSource,
  onOpenBountySources,
  onOpenLabArticle,
  onOpenSearch,
}: LandingPageViewProps) {
  const featuredLabs = useMemo(() => {
    const withPhotos = labArticles.filter((a) => Boolean(a.coverImage) && a.hasPoc);
    const others = labArticles.filter((a) => !withPhotos.includes(a));
    return [...withPhotos, ...others].slice(0, 6);
  }, [labArticles]);

  const metrics = [
    {
      label: 'Write-Up Unik (0 Duplikat)',
      value: (manifest?.totalWriteups ?? 22636).toLocaleString('id-ID'),
      accent: 'text-zinc-100',
    },
    {
      label: 'Full Baca Langsung In-App',
      value: (manifest?.fullOfflineCount ?? 5000).toLocaleString('id-ID'),
      accent: 'text-emerald-400',
    },
    {
      label: 'CTF Write-Ups & Solver',
      value: (manifest?.ctfFullCount ?? 719).toLocaleString('id-ID'),
      accent: 'text-violet-300',
    },
    {
      label: 'CVE KEV & EPSS Scored',
      value: (cveBundle?.cves.length ?? 1834).toLocaleString('id-ID'),
      accent: 'text-rose-300',
    },
    {
      label: 'Program Bounty & Tools',
      value: `${(bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID')} / ${toolsBundle?.totalTools ?? 69}`,
      accent: 'text-sky-300',
    },
  ];

  const modules = [
    {
      title: 'Write-Up Vault & PoC',
      badge: `${(manifest?.totalWriteups ?? 22636).toLocaleString('id-ID')} unik`,
      desc: 'Ribuan laporan HackerOne, LampungCySec, PentesterLand, Lab Research, dan GitHub — lengkap dengan penjelasan penuh & foto PoC langsung di web.',
      icon: BookOpenText,
      action: () => onOpenVaultSource('lampungcysec'),
      cta: 'Buka Vault',
    },
    {
      title: 'CTF Competition Write-Ups',
      badge: `${(manifest?.ctfFullCount ?? 719).toLocaleString('id-ID')} write-ups`,
      desc: 'Pembahasan lengkap Web, Pwn, Crypto, Reverse, Forensics & Blockchain dari TCP1P, DownUnderCTF, p4-team, dan perfectblue beserta solver script.',
      icon: FlagBanner,
      action: () => onOpenVaultSource('ctf'),
      cta: 'Buka CTF',
    },
    {
      title: 'Security & Pentest Tools',
      badge: `${toolsBundle?.totalTools ?? 69} tools`,
      desc: 'Arsenal recon, scanner, proxy, fuzzing, exploit, mobile reverse & Web3 lengkap dengan perintah install dan contoh penggunaan CLI.',
      icon: Wrench,
      action: () => onNavigateTab('tools'),
      cta: 'Buka Tools',
    },
    {
      title: 'Sumber Program Bug Bounty',
      badge: `${(bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID')} program`,
      desc: 'Ekstraksi menyeluruh BugBountyDirectory, HackerOne, Bugcrowd, Intigriti & YesWeHack lengkap dengan scope target & reward tier.',
      icon: Target,
      action: onOpenBountySources,
      cta: 'Cari Program',
    },
    {
      title: 'Advanced CVE Intelligence',
      badge: `${(cveBundle?.cves.length ?? 1834).toLocaleString('id-ID')} CVEs`,
      desc: 'Database CISA KEV aktif, skor probabilitas eksploitasi FIRST.org EPSS, CVSS, CWE, detection check siap salin, dan referensi PoC.',
      icon: Fire,
      action: () => onNavigateTab('intel'),
      cta: 'Buka CVE Intel',
    },
    {
      title: 'Payloads & Bypass Library',
      badge: `${catalog?.topicCount ?? 64} modul`,
      desc: 'Referensi cepat 1.123 bab payload eksploitasi & 18 kategori WAF/filter bypass dengan contoh nyata dari laporan bug bounty terverifikasi.',
      icon: ShieldWarning,
      action: () => onNavigateTab('payloads'),
      cta: 'Buka Payloads',
    },
  ];

  return (
    <div className="pb-20 space-y-16">
      {/* Editorial Hero Section */}
      <section className="border-b border-zinc-800/80 bg-[#0B0B0E]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-12 pb-14 lg:pt-16 lg:pb-18 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-5">
              <div className="inline-flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
                <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
                  LIVE ARCHIVE · 0 DUPLIKAT
                </span>
                <span className="rounded border border-zinc-800 bg-[#111113] px-2.5 py-0.5 text-zinc-400">
                  Full In-App Reader + Screenshot PoC
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-[#FAFAFA] leading-[1.08]">
                Pustaka Write-Up, PoC, CTF &amp; Intelijen Bug Bounty Terpadu.
              </h1>

              <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
                Satu portal riset keamanan terstruktur untuk membaca ribuan laporan bug bounty
                penuh, write-up lomba CTF, database CISA KEV + EPSS, direktori program bug bounty
                lintas platform, hingga arsenal tools pentest — cepat, bersih, dan terdeduplikasi.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('vault')}
                  className="inline-flex items-center gap-2 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Jelajahi Arsip Write-Up</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVaultSource('ctf')}
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-[#111113] hover:bg-zinc-800 text-zinc-200 px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  <FlagBanner size={15} weight="light" className="text-violet-300" />
                  <span>CTF Write-Ups</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tools')}
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-[#111113] hover:bg-zinc-800 text-zinc-200 px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  <Wrench size={15} weight="light" className="text-emerald-400" />
                  <span>Tools</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenBountySources}
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-[#111113] hover:bg-zinc-800 text-zinc-200 px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  <Target size={15} weight="light" className="text-sky-400" />
                  <span>Sumber Bounty</span>
                </button>
              </div>
            </div>

            {/* Right Quick Command Box */}
            <div className="lg:col-span-4">
              <div className="rounded-lg border border-zinc-800 bg-[#111113] p-5 space-y-4">
                <div className="flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
                  <span>PENCARIAN INSTAN</span>
                  <kbd className="rounded border border-zinc-700 bg-[#09090B] px-1.5 py-0.5 text-[10px] text-zinc-300">
                    Ctrl K
                  </kbd>
                </div>

                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="w-full flex items-center gap-2.5 rounded-md border border-zinc-800 bg-[#09090B] hover:border-zinc-700 px-3.5 py-2.5 text-left text-xs text-zinc-400 transition-colors cursor-pointer"
                >
                  <MagnifyingGlass size={15} weight="light" className="text-zinc-500 shrink-0" />
                  <span className="truncate">
                    Cari XSS, SSRF, CVE-2026, #639684, TCP1P...
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2 font-mono-code text-[11px]">
                  <button
                    type="button"
                    onClick={() => onOpenVaultSource('hackerone')}
                    className="rounded border border-zinc-800 bg-[#09090B] hover:bg-zinc-900 px-3 py-2 text-left text-zinc-300 cursor-pointer"
                  >
                    <span className="text-zinc-500 block text-[10px]">HackerOne</span>
                    <strong className="text-zinc-100">
                      {(manifest?.localReportWriteupCount ?? 3172).toLocaleString('id-ID')} Full
                    </strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenVaultSource('labs')}
                    className="rounded border border-zinc-800 bg-[#09090B] hover:bg-zinc-900 px-3 py-2 text-left text-zinc-300 cursor-pointer"
                  >
                    <span className="text-zinc-500 block text-[10px]">Lab Research</span>
                    <strong className="text-zinc-100">
                      {manifest?.labArticleCount ?? labArticles.length} Deep PoC
                    </strong>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live Telemetry Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-lg border border-zinc-800/90 bg-[#111113] px-4 py-3.5 space-y-1"
              >
                <p className={`font-display text-2xl sm:text-3xl font-semibold tabular-nums ${m.accent}`}>
                  {m.value}
                </p>
                <p className="font-mono-code text-[11px] text-zinc-400">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6-Module Platform Explorer */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-widest text-zinc-500">
              EKOSISTEM RISET
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100">
              Enam Modul Utama dalam Satu Portal
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={mod.action}
                className="group rounded-lg border border-zinc-800 bg-[#111113] hover:border-zinc-700 p-5 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-9 h-9 rounded-md border border-zinc-800 bg-[#09090B] flex items-center justify-center text-zinc-200">
                      <Icon size={18} weight="light" />
                    </div>
                    <span className="rounded border border-zinc-800 bg-[#09090B] px-2 py-0.5 font-mono-code text-[11px] text-zinc-300">
                      {mod.badge}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-semibold text-zinc-100">
                      {mod.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 font-mono-code text-xs text-zinc-200 group-hover:text-white">
                  <span>{mod.cta}</span>
                  <ArrowUpRight size={13} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Visual Write-Ups Showcase */}
      {featuredLabs.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="font-mono-code text-[11px] uppercase tracking-widest text-zinc-500">
                WRITE-UP PILIHAN DENGAN VISUAL &amp; POC
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100">
                Riset Deep-Dive Lengkap In-App
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenVaultSource('labs')}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111113] hover:bg-zinc-800 px-3.5 py-2 font-mono-code text-xs text-zinc-200 cursor-pointer self-start sm:self-auto"
            >
              <span>Lihat Semua Lab PoC</span>
              <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredLabs.map((art) => (
              <FeaturedLabCard
                key={art.slug}
                article={art}
                onOpen={() => onOpenLabArticle(art.slug, art.shard)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Creator Attribution Banner — Naura Ghifari Azhar */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg border border-zinc-700 bg-[#09090B] flex items-center justify-center shrink-0 text-zinc-100 font-display font-semibold text-sm">
              NGA
            </div>
            <div className="space-y-1">
              <p className="font-mono-code text-[10px] uppercase tracking-widest text-emerald-400">
                DIBUAT &amp; DIKURASI OLEH
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-zinc-100">
                Naura Ghifari Azhar
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
                Pelajari latar belakang, visi arsitektur, dan bagaimana seluruh dataset write-up,
                CTF, CVE, serta sumber bug bounty ini dirancang agar bebas duplikat dan nyaman dibaca.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('creator')}
            className="inline-flex items-center gap-2 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 px-4 py-2.5 text-xs font-semibold cursor-pointer shrink-0 self-start md:self-center"
          >
            <UserCircle size={16} weight="light" />
            <span>Profil Pembuat Web</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
      </section>
    </div>
  );
}

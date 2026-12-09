import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  Broadcast,
  Certificate,
  FlagBanner,
  GithubLogo,
  Globe,
  Image as ImageIcon,
  MagnifyingGlass,
  Target,
  TerminalWindow,
  UserCircle,
  Wrench,
} from '@phosphor-icons/react';
import { GITHUB_REPO_URL } from '../../lib/archiveApi';
import type {
  ArchiveCatalog,
  BountyDirectoryBundle,
  BreachNewsBundle,
  CsirtIndonesiaBundle,
  CveLibraryBundle,
  LabWriteupSummary,
  PortalTab,
  ToolsDirectoryBundle,
  VaultManifest,
} from '../../types/archive';
import { BezelCard, EyebrowPill, IslandButton, Reveal } from '../ui/VanguardPrimitives';

interface LandingPageViewProps {
  manifest: VaultManifest | null;
  catalog: ArchiveCatalog | null;
  labArticles: LabWriteupSummary[];
  cveBundle: CveLibraryBundle | null;
  bountyDirectory: BountyDirectoryBundle | null;
  csirtBundle: CsirtIndonesiaBundle | null;
  breachNews: BreachNewsBundle | null;
  toolsBundle: ToolsDirectoryBundle | null;
  onNavigateTab: (tab: PortalTab) => void;
  onOpenVaultSource: (src: 'lampungcysec' | 'ctf' | 'labs' | 'hackerone' | 'all') => void;
  onOpenBountySources: () => void;
  onOpenCsirtId: () => void;
  onOpenLabArticle: (slug: string, shard?: number) => void;
  onOpenSearch: () => void;
}

function FeaturedLabCard({
  article,
  featured = false,
  onOpen,
}: {
  article: LabWriteupSummary;
  featured?: boolean;
  onOpen: () => void;
}) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group w-full h-full bezel-shell-md text-left cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 active:scale-[0.99]"
    >
      <div className="bezel-core-md h-full overflow-hidden flex flex-col justify-between">
        <div>
          {article.coverImage && !imgErr ? (
            <div
              className={`relative w-full ${
                featured ? 'h-56 sm:h-72' : 'h-44'
              } bg-[#07070A] overflow-hidden`}
            >
              <img
                src={article.coverImage}
                alt={article.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover object-top opacity-90 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.04] group-hover:opacity-100"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0A0A0E] to-transparent" />
              {(article.imageCount ?? 0) > 0 && (
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#050505]/85 ring-1 ring-white/15 px-2.5 py-0.5 font-mono-code text-[10px] text-zinc-200">
                  <ImageIcon size={11} weight="light" />
                  {article.imageCount} foto
                </span>
              )}
            </div>
          ) : (
            <div className="h-36 w-full bg-[#09090D] p-5 flex items-end justify-between bg-dot-grid">
              <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                {article.sourceBadge} · LAB RESEARCH
              </span>
              <TerminalWindow size={18} weight="light" className="text-zinc-600" />
            </div>
          )}

          <div className="p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2 font-mono-code text-[10px]">
              <span className="rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] px-2.5 py-0.5 text-zinc-300">
                {article.sourceBadge}
              </span>
              {article.codeCount > 0 && (
                <span className="rounded-full bg-emerald-500/12 ring-1 ring-emerald-400/25 px-2.5 py-0.5 text-emerald-300">
                  {article.codeCount} PoC
                </span>
              )}
              {article.publishedAt && (
                <span className="text-zinc-500">{article.publishedAt.slice(0, 10)}</span>
              )}
            </div>

            <h3
              className={`font-display ${
                featured ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              } font-medium tracking-[-0.02em] text-zinc-100 group-hover:text-white leading-snug line-clamp-2`}
            >
              {article.title}
            </h3>

            <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed line-clamp-2">
              {article.excerpt}
            </p>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-white/[0.05] flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
          <span className="truncate">{article.author}</span>
          <span className="w-8 h-8 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1] flex items-center justify-center text-zinc-200 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#F4F4F5] group-hover:text-[#050505] shrink-0">
            <ArrowUpRight size={13} weight="light" />
          </span>
        </div>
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
  csirtBundle,
  breachNews,
  toolsBundle,
  onNavigateTab,
  onOpenVaultSource,
  onOpenBountySources,
  onOpenCsirtId,
  onOpenLabArticle,
  onOpenSearch,
}: LandingPageViewProps) {
  const featuredLabs = useMemo(() => {
    const withPhotos = labArticles.filter((a) => Boolean(a.coverImage) && a.hasPoc);
    const others = labArticles.filter((a) => !withPhotos.includes(a));
    return [...withPhotos, ...others].slice(0, 5);
  }, [labArticles]);

  const visualNewsPreview = useMemo(() => {
    const items = breachNews?.items ?? [];
    const idPhoto = items.find((x) => x.region === 'indonesia' && Boolean(x.coverImage));
    const globalPhotos = items.filter(
      (x) => x.region === 'global' && Boolean(x.coverImage) && x.id !== idPhoto?.id
    );
    const list = [
      ...(globalPhotos[0] ? [globalPhotos[0]] : []),
      ...(idPhoto ? [idPhoto] : []),
      ...(globalPhotos[1] ? [globalPhotos[1]] : []),
    ];
    return list.slice(0, 3);
  }, [breachNews]);

  const totalWriteups = manifest?.totalWriteups ?? 25318;
  const fullOffline = manifest?.fullOfflineCount ?? 10419;
  const ctfCount = manifest?.ctfFullCount ?? 2722;
  const cveCount = cveBundle?.cves.length ?? 1834;
  const bountyCount = bountyDirectory?.totalPrograms ?? 1158;
  const csirtCount = csirtBundle?.totalCsirts ?? 279;
  const breachCount = breachNews?.totalItems ?? 373;
  const toolsCount = toolsBundle?.totalTools ?? 3116;

  const bentoModules = [
    {
      span: 'lg:col-span-7',
      eyebrow: 'MASTER ARCHIVE',
      title: 'Write-Up Vault & Medium 2026',
      badge: `${totalWriteups.toLocaleString('id-ID')} unik`,
      accent: 'text-emerald-300 bg-emerald-500/10 ring-emerald-400/25',
      desc: 'Ribuan laporan HackerOne, Medium Full 2026, LampungCySec, PentesterLand, Lab PoC & GitHub lengkap dengan screenshot PoC terbaca utuh langsung di dalam web.',
      icon: BookOpenText,
      action: () => onOpenVaultSource('lampungcysec'),
      cta: 'Buka Write-Up Vault',
    },
    {
      span: 'lg:col-span-5',
      eyebrow: 'REALTIME NEWSROOM',
      title: 'Berita Breach Dunia & ID',
      badge: `${breachCount} live`,
      accent: 'text-rose-200 bg-rose-500/14 ring-rose-400/30',
      desc: 'Pantau dan baca berita lengkap dengan foto editorial dari Detik Security, CNN/CNBC ID, The Hacker News, BleepingComputer, CISA & RansomWatch secara realtime.',
      icon: Broadcast,
      action: () => onNavigateTab('breach-news'),
      cta: 'Buka Newsroom Live',
    },
    {
      span: 'lg:col-span-5',
      eyebrow: 'COMPETITIVE SECURITY',
      title: 'CTF Competition (2014–2026)',
      badge: `${ctfCount.toLocaleString('id-ID')} write-ups`,
      accent: 'text-violet-200 bg-violet-500/12 ring-violet-400/25',
      desc: 'Ribuan pembahasan Web, Pwn, Crypto, Reverse & Forensics dari 32 repositori CTF dunia termasuk HTB Cyber Apocalypse 2026, TCP1P, SekaiCTF & DownUnderCTF.',
      icon: FlagBanner,
      action: () => onOpenVaultSource('ctf'),
      cta: 'Jelajahi CTF 2026',
    },
    {
      span: 'lg:col-span-7',
      eyebrow: 'RESPONSIBLE DISCLOSURE ID',
      title: 'CSIRT Indonesia (Sertifikat + Email Resmi)',
      badge: `${csirtCount} instansi`,
      accent: 'text-emerald-200 bg-emerald-500/12 ring-emerald-400/25',
      desc: 'Direktori CSIRT Kementerian, Pemerintah Daerah, Universitas & BUMN lengkap alamat email resmi, PGP Key, RFC 2350, filter sertifikat apresiasi & template email 1-klik.',
      icon: Certificate,
      action: onOpenCsirtId,
      cta: 'Buka Direktori CSIRT ID',
    },
    {
      span: 'lg:col-span-6',
      eyebrow: 'OFFENSIVE ARSENAL',
      title: 'Security & Pentest Tools',
      badge: `${toolsCount.toLocaleString('id-ID')} tools`,
      accent: 'text-sky-200 bg-sky-500/12 ring-sky-400/25',
      desc: 'Direktori 3.100+ tools Recon, OSINT, Scanner, Proxy, Fuzzing, Exploit, Malware Analysis, Reverse Engineering & Web3 lengkap CLI Quickstart siap salin.',
      icon: Wrench,
      action: () => onNavigateTab('tools'),
      cta: 'Buka Arsenal Tools',
    },
    {
      span: 'lg:col-span-6',
      eyebrow: 'VULNERABILITY INTELLIGENCE',
      title: 'Dossier Program Bounty & CVE KEV',
      badge: `${bountyCount.toLocaleString('id-ID')} / ${cveCount.toLocaleString('id-ID')}`,
      accent: 'text-amber-200 bg-amber-500/12 ring-amber-400/25',
      desc: `Dossier program bug bounty lengkap (SLA, reward matrix, export scope .txt, out-of-scope) + ${cveCount.toLocaleString('id-ID')} CVE CISA KEV & EPSS + ${catalog?.topicCount ?? 64} modul payload.`,
      icon: Target,
      action: onOpenBountySources,
      cta: 'Buka Bounty & CVE',
    },
  ];

  return (
    <div className="min-h-[100dvh] pb-28">
      {/* =====================================================================
          1. EDITORIAL SPLIT HERO — MACRO-WHITESPACE & DOUBLE-BEZEL CONSOLE
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-12 sm:pt-20 pb-24 lg:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <Reveal className="lg:col-span-7 space-y-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <EyebrowPill tone="emerald" pulse>
                Zero-Duplicate Security Archive
              </EyebrowPill>
              <EyebrowPill tone="neutral">
                Full In-App Reader · Realtime Intel
              </EyebrowPill>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-[68px] font-medium tracking-[-0.035em] text-white leading-[0.99]">
              Pustaka Write-Up,{' '}
              <span className="text-zinc-400">Breach Live &amp;</span>{' '}
              Riset Keamanan.
            </h1>

            <p className="text-sm sm:text-base lg:text-[17px] text-zinc-400 max-w-2xl leading-[1.75]">
              Ruang riset terpadu untuk membaca ribuan laporan bug bounty &amp; CTF 2026 secara
              utuh, memantau berita kebocoran data Dunia &amp; Indonesia secara realtime, serta
              mengakses 279 CSIRT Indonesia dan 3.100+ security tools dalam satu arsitektur cepat.
            </p>

            {/* Button-in-Button Island CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <IslandButton
                variant="primary"
                onClick={() => onNavigateTab('vault')}
                icon={<ArrowRight size={15} weight="light" />}
              >
                Jelajahi {totalWriteups.toLocaleString('id-ID')} Write-Ups
              </IslandButton>

              <IslandButton
                variant="accent-rose"
                onClick={() => onNavigateTab('breach-news')}
                icon={<Broadcast size={14} weight="light" />}
              >
                Berita Breach Live
              </IslandButton>

              <IslandButton
                variant="secondary"
                href={GITHUB_REPO_URL}
                icon={<GithubLogo size={14} weight="light" />}
              >
                GitHub Repo
              </IslandButton>
            </div>
          </Reveal>

          {/* Right Double-Bezel Machined Telemetry Console */}
          <Reveal delayMs={100} className="lg:col-span-5">
            <BezelCard size="lg">
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2 font-mono-code text-[11px] text-zinc-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>HUNTERS // INDEX TELEMETRY</span>
                  </div>
                  <kbd className="rounded-full bg-white/[0.05] ring-1 ring-white/[0.1] px-2.5 py-0.5 font-mono-code text-[10px] text-zinc-400">
                    ⌘K
                  </kbd>
                </div>

                {/* Global Search Trigger Pill */}
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="group w-full flex items-center justify-between gap-3 rounded-full bg-[#050507] ring-1 ring-white/[0.09] hover:ring-emerald-400/35 px-4 py-3 text-left text-xs text-zinc-400 transition-shadow duration-500 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <MagnifyingGlass size={15} weight="light" className="text-emerald-400 shrink-0" />
                    <span className="truncate">
                      Cari XSS, SSRF, CVE-2026, #639684, CSIRT, Nuclei...
                    </span>
                  </span>
                  <ArrowUpRight
                    size={13}
                    weight="light"
                    className="text-zinc-500 group-hover:text-zinc-200 shrink-0"
                  />
                </button>

                {/* Concise 2x2 Hardware Stat Cells */}
                <div className="grid grid-cols-2 gap-3 font-mono-code">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('vault')}
                    className="rounded-2xl bg-white/[0.025] hover:bg-white/[0.055] ring-1 ring-white/[0.07] p-4 text-left transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
                  >
                    <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 block">
                      Full In-App
                    </span>
                    <span className="mt-1 block font-display text-2xl font-medium text-emerald-300 tabular-nums">
                      {fullOffline.toLocaleString('id-ID')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenVaultSource('ctf')}
                    className="rounded-2xl bg-white/[0.025] hover:bg-white/[0.055] ring-1 ring-white/[0.07] p-4 text-left transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
                  >
                    <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 block">
                      CTF 2014–2026
                    </span>
                    <span className="mt-1 block font-display text-2xl font-medium text-violet-300 tabular-nums">
                      {ctfCount.toLocaleString('id-ID')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateTab('tools')}
                    className="rounded-2xl bg-white/[0.025] hover:bg-white/[0.055] ring-1 ring-white/[0.07] p-4 text-left transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
                  >
                    <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 block">
                      Security Tools
                    </span>
                    <span className="mt-1 block font-display text-2xl font-medium text-sky-300 tabular-nums">
                      {toolsCount.toLocaleString('id-ID')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenCsirtId}
                    className="rounded-2xl bg-white/[0.025] hover:bg-white/[0.055] ring-1 ring-white/[0.07] p-4 text-left transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
                  >
                    <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 block">
                      CSIRT Indonesia
                    </span>
                    <span className="mt-1 block font-display text-2xl font-medium text-white tabular-nums">
                      {csirtCount.toLocaleString('id-ID')}
                    </span>
                  </button>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
                  <span>
                    CVE KEV: <strong className="text-zinc-200">{cveCount.toLocaleString('id-ID')}</strong>
                  </span>
                  <span>
                    Bounty: <strong className="text-zinc-200">{bountyCount.toLocaleString('id-ID')}</strong>
                  </span>
                  <span className="text-emerald-400">0 duplikat</span>
                </div>
              </div>
            </BezelCard>
          </Reveal>
        </div>
      </section>

      {/* =====================================================================
          2. REALTIME BREACH NEWS VISUAL DISPATCH (RIGHT ON LANDING PAGE!)
         ===================================================================== */}
      {visualNewsPreview.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-24 border-t border-white/[0.06] space-y-10">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-3">
                <EyebrowPill tone="rose" pulse>
                  Live Breach Dispatch · Global &amp; Indonesia
                </EyebrowPill>
                <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white">
                  Berita Insiden Siber Terkini
                </h2>
              </div>
              <IslandButton
                variant="secondary"
                onClick={() => onNavigateTab('breach-news')}
              >
                Buka Newsroom Realtime ({breachCount})
              </IslandButton>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7">
            {/* Lead Photo Card (7 cols) */}
            {visualNewsPreview[0] && (
              <Reveal delayMs={40} className="lg:col-span-7">
                <button
                  type="button"
                  onClick={() => onNavigateTab('breach-news')}
                  className="group w-full h-full bezel-shell text-left cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1"
                >
                  <div className="bezel-core h-full overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-[#07070A]">
                        <img
                          src={visualNewsPreview[0].coverImage}
                          alt={visualNewsPreview[0].title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover opacity-90 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.04]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0E] via-[#0A0A0E]/20 to-transparent" />
                        <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-[#050505]/80 ring-1 ring-white/15 px-3 py-1 font-mono-code text-[10px] uppercase tracking-[0.14em] text-zinc-100">
                          <Globe size={11} weight="light" />
                          {visualNewsPreview[0].region === 'indonesia' ? 'Indonesia' : 'Global'} ·{' '}
                          {visualNewsPreview[0].source}
                        </span>
                      </div>
                      <div className="p-6 sm:p-7 space-y-3">
                        <h3 className="font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-white leading-snug line-clamp-2">
                          {visualNewsPreview[0].title}
                        </h3>
                        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed line-clamp-2">
                          {visualNewsPreview[0].summary}
                        </p>
                      </div>
                    </div>
                    <div className="px-6 sm:px-7 pb-6 flex items-center justify-between font-mono-code text-[11px] text-emerald-300">
                      <span>Baca Artikel Penuh di Web</span>
                      <ArrowUpRight
                        size={14}
                        weight="light"
                        className="transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </div>
                  </div>
                </button>
              </Reveal>
            )}

            {/* Stacked Photo News (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {visualNewsPreview.slice(1, 3).map((news, idx) => (
                <Reveal key={news.id} delayMs={90 + idx * 50} className="flex-1">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('breach-news')}
                    className="group w-full h-full bezel-shell-md text-left cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1"
                  >
                    <div className="bezel-core-md h-full overflow-hidden flex flex-col sm:flex-row">
                      {news.coverImage && (
                        <div className="sm:w-44 h-40 sm:h-auto shrink-0 overflow-hidden bg-[#07070A]">
                          <img
                            src={news.coverImage}
                            alt={news.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover opacity-90 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.05]"
                          />
                        </div>
                      )}
                      <div className="p-5 flex flex-col justify-between gap-3 flex-1 min-w-0">
                        <div className="space-y-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-code text-[10px] uppercase tracking-[0.14em] ${
                              news.region === 'indonesia'
                                ? 'bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/25'
                                : 'bg-sky-500/12 text-sky-200 ring-1 ring-sky-400/25'
                            }`}
                          >
                            {news.region === 'indonesia' ? 'Indonesia' : 'Global'} · {news.source}
                          </span>
                          <h3 className="font-display text-base font-medium text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
                            {news.title}
                          </h3>
                        </div>
                        <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] text-zinc-400 group-hover:text-emerald-300 transition-colors">
                          <span>Baca Full In-App</span>
                          <ArrowUpRight size={12} weight="light" />
                        </span>
                      </div>
                    </div>
                  </button>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          3. ASYMMETRICAL 6-MODULE ECOSYSTEM BENTO
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-24 border-t border-white/[0.06] space-y-12">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <EyebrowPill tone="emerald">Arsitektur Ekosistem</EyebrowPill>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white">
                Enam Pilar Riset dalam Satu Ruang
              </h2>
            </div>
            <p className="font-mono-code text-xs text-zinc-500">
              Terindeks · Terdeduplikasi · Tanpa Distraksi
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7">
          {bentoModules.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <Reveal key={mod.title} delayMs={Math.min(idx * 50, 200)} className={mod.span}>
                <button
                  type="button"
                  onClick={mod.action}
                  className="group w-full h-full bezel-shell text-left cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 active:scale-[0.99]"
                >
                  <div className="bezel-core h-full p-6 sm:p-8 flex flex-col justify-between gap-8">
                    <div className="space-y-5">
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className={`w-11 h-11 rounded-2xl ring-1 flex items-center justify-center ${mod.accent}`}
                        >
                          <Icon size={21} weight="light" />
                        </div>
                        <span className="rounded-full bg-white/[0.04] ring-1 ring-white/[0.09] px-3 py-1 font-mono-code text-[11px] text-zinc-300">
                          {mod.badge}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                          {mod.eyebrow}
                        </p>
                        <h3 className="font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-zinc-100 group-hover:text-white">
                          {mod.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-zinc-400 leading-[1.75]">
                          {mod.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-white/[0.05]">
                      <span className="font-mono-code text-xs text-zinc-300 group-hover:text-white transition-colors">
                        {mod.cta}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1] flex items-center justify-center text-zinc-200 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#F4F4F5] group-hover:text-[#050505]">
                        <ArrowUpRight size={15} weight="light" />
                      </span>
                    </div>
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          4. FEATURED VISUAL WRITE-UPS ASYMMETRICAL SHOWCASE
         ===================================================================== */}
      {featuredLabs.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-24 border-t border-white/[0.06] space-y-12">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-3">
                <EyebrowPill tone="sky">Visual Write-Ups &amp; Deep PoC</EyebrowPill>
                <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white">
                  Sorotan Riset Lengkap In-App
                </h2>
              </div>
              <IslandButton
                variant="secondary"
                onClick={() => onOpenVaultSource('labs')}
              >
                Lihat Semua Lab PoC
              </IslandButton>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7">
            {featuredLabs[0] && (
              <Reveal className="lg:col-span-7">
                <FeaturedLabCard
                  article={featuredLabs[0]}
                  featured
                  onOpen={() => onOpenLabArticle(featuredLabs[0].slug, featuredLabs[0].shard)}
                />
              </Reveal>
            )}
            {featuredLabs[1] && (
              <Reveal delayMs={60} className="lg:col-span-5">
                <FeaturedLabCard
                  article={featuredLabs[1]}
                  featured
                  onOpen={() => onOpenLabArticle(featuredLabs[1].slug, featuredLabs[1].shard)}
                />
              </Reveal>
            )}
            {featuredLabs.slice(2, 5).map((art, i) => (
              <Reveal key={art.slug} delayMs={90 + i * 45} className="lg:col-span-4">
                <FeaturedLabCard
                  article={art}
                  onOpen={() => onOpenLabArticle(art.slug, art.shard)}
                />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          5. CREATOR SPOTLIGHT — NAURA GHIFARI AZHAR
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-16">
        <Reveal>
          <BezelCard size="lg" innerClassName="p-8 sm:p-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-white/[0.05] ring-1 ring-white/[0.14] flex items-center justify-center shrink-0 text-white font-display font-medium text-lg shadow-[inset_0_1px_1px_rgba(255,255,255,0.16)]">
                  NGA
                </div>
                <div className="space-y-2">
                  <EyebrowPill tone="emerald">Creator &amp; Archive Architect</EyebrowPill>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white">
                    Naura Ghifari Azhar
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
                    Mengenal arsitek di balik platform ini, pipeline zero-duplicate, serta kurasi
                    terbuka untuk peneliti keamanan, pemburu bug bounty, dan pemain CTF Indonesia.
                  </p>
                </div>
              </div>

              <IslandButton
                variant="primary"
                onClick={() => onNavigateTab('creator')}
                icon={<UserCircle size={15} weight="light" />}
                className="shrink-0 self-start md:self-center"
              >
                Profil Pembuat Web
              </IslandButton>
            </div>
          </BezelCard>
        </Reveal>
      </section>
    </div>
  );
}

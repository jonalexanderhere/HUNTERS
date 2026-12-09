import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  Broadcast,
  Certificate,
  FlagBanner,
  GithubLogo,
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
      className="group modern-panel modern-card rounded-xl overflow-hidden text-left flex flex-col justify-between cursor-pointer"
    >
      <div>
        {article.coverImage && !imgErr ? (
          <div className="relative h-44 w-full bg-[#09090B] border-b border-white/[0.07] overflow-hidden">
            <img
              src={article.coverImage}
              alt={article.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-300"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B0B0E] to-transparent" />
            {(article.imageCount ?? 0) > 0 && (
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-white/[0.14] bg-zinc-950/85 backdrop-blur-md px-2 py-0.5 font-mono-code text-[10px] text-zinc-200">
                <ImageIcon size={11} />
                {article.imageCount} foto
              </span>
            )}
          </div>
        ) : (
          <div className="h-32 w-full bg-[#0C0C10] border-b border-white/[0.07] p-4 flex items-end justify-between">
            <span className="font-mono-code text-[10px] uppercase tracking-widest text-zinc-500">
              {article.sourceBadge} · LAB RESEARCH
            </span>
            <TerminalWindow size={18} weight="light" className="text-zinc-600" />
          </div>
        )}

        <div className="p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[10px]">
            <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-zinc-300">
              {article.sourceBadge}
            </span>
            {article.codeCount > 0 && (
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                {article.codeCount} PoC
              </span>
            )}
            {article.publishedAt && (
              <span className="text-zinc-500">{article.publishedAt.slice(0, 10)}</span>
            )}
          </div>

          <h3 className="font-display text-base font-semibold text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
            {article.title}
          </h3>

          <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">{article.excerpt}</p>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-white/[0.06] bg-white/[0.015] flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
        <span className="truncate">{article.author}</span>
        <span className="inline-flex items-center gap-1 text-zinc-200 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-all shrink-0">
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
    return [...withPhotos, ...others].slice(0, 6);
  }, [labArticles]);

  const totalWriteups = manifest?.totalWriteups ?? 25318;
  const fullOffline = manifest?.fullOfflineCount ?? 10200;
  const ctfCount = manifest?.ctfFullCount ?? 2722;
  const cveCount = cveBundle?.cves.length ?? 1834;
  const bountyCount = bountyDirectory?.totalPrograms ?? 1158;
  const csirtCount = csirtBundle?.totalCsirts ?? 279;
  const breachCount = breachNews?.totalItems ?? 386;
  const toolsCount = toolsBundle?.totalTools ?? 3116;

  const modules = [
    {
      title: 'Write-Up Vault & Medium 2026',
      badge: `${totalWriteups.toLocaleString('id-ID')} unik`,
      accent: 'text-emerald-300 border-emerald-500/25 bg-emerald-500/10',
      desc: 'Ribuan laporan HackerOne, Medium Full (2026), LampungCySec, PentesterLand, Lab PoC & GitHub lengkap dengan foto PoC in-app.',
      icon: BookOpenText,
      action: () => onOpenVaultSource('lampungcysec'),
      cta: 'Buka Vault',
    },
    {
      title: 'CTF Competition (2014–2026)',
      badge: `${ctfCount.toLocaleString('id-ID')} write-ups`,
      accent: 'text-violet-300 border-violet-500/25 bg-violet-500/10',
      desc: 'Ribuan pembahasan Web, Pwn, Crypto, Reverse & Forensics dari 32 repo termasuk HTB Cyber Apocalypse 2026, TCP1P, SekaiCTF & DownUnderCTF.',
      icon: FlagBanner,
      action: () => onOpenVaultSource('ctf'),
      cta: 'Buka CTF',
    },
    {
      title: 'Berita Breach Dunia & Indonesia',
      badge: `${breachCount} live feed`,
      accent: 'text-rose-300 border-rose-500/30 bg-rose-500/15',
      desc: 'Monitor insiden kebocoran data, ransomware watch & peringatan siber global maupun Indonesia secara live dengan tombol sinkronisasi.',
      icon: Broadcast,
      action: () => onNavigateTab('breach-news'),
      cta: 'Pantau Live',
    },
    {
      title: 'CSIRT Indonesia (Sertifikat + Email)',
      badge: `${csirtCount} instansi`,
      accent: 'text-emerald-200 border-emerald-500/30 bg-emerald-500/10',
      desc: 'Direktori CSIRT Kementerian, Pemda, Universitas & BUMN lengkap email pelaporan resmi, PGP Key, template email & badge sertifikat apresiasi.',
      icon: Certificate,
      action: onOpenCsirtId,
      cta: 'Buka CSIRT ID',
    },
    {
      title: 'Security & Pentest Tools',
      badge: `${toolsCount.toLocaleString('id-ID')} tools`,
      accent: 'text-sky-300 border-sky-500/25 bg-sky-500/10',
      desc: 'Direktori 3.100+ tools Recon, OSINT, Scanner, Proxy, Fuzzing, Exploit, Malware, Reverse & Web3 dengan CLI Quickstart siap salin.',
      icon: Wrench,
      action: () => onNavigateTab('tools'),
      cta: 'Jelajahi Tools',
    },
    {
      title: 'Dossier Program Bounty & CVE',
      badge: `${bountyCount.toLocaleString('id-ID')} / ${cveCount.toLocaleString('id-ID')}`,
      accent: 'text-amber-200 border-amber-500/25 bg-amber-500/10',
      desc: `Dossier program bounty (SLA, reward tier, in-scope export .txt, out-of-scope) + ${cveCount.toLocaleString('id-ID')} CVE CISA KEV & EPSS + ${catalog?.topicCount ?? 64} modul payload.`,
      icon: Target,
      action: onOpenBountySources,
      cta: 'Buka Bounty & CVE',
    },
  ];

  return (
    <div className="pb-20 space-y-20">
      {/* Modern Architectural Hero */}
      <section className="relative border-b border-white/[0.07] bg-dot-grid hero-horizon overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-20 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  ZERO-DUPLICATE RESEARCH ARCHIVE
                </span>
                <span className="rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1 text-zinc-400">
                  Full In-App Reader + Visual PoCs
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-semibold tracking-tight text-white leading-[1.06]">
                Pustaka Write-Up,{' '}
                <span className="bg-gradient-to-r from-zinc-100 via-emerald-200 to-sky-200 bg-clip-text text-transparent">
                  CTF, Tools &amp; PoC
                </span>{' '}
                Keamanan Terpadu.
              </h1>

              <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
                Satu workspace riset keamanan siber modern untuk membaca ribuan laporan bug bounty
                lengkap, ribuan pembahasan lomba CTF, ribuan arsenal security tools, database CISA
                KEV + EPSS, serta direktori program bounty global tanpa distraksi.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('vault')}
                  className="inline-flex items-center gap-2 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-lg shadow-white/5 transition-all cursor-pointer"
                >
                  <span>Jelajahi Write-Ups</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVaultSource('ctf')}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-medium transition-all cursor-pointer"
                >
                  <FlagBanner size={15} weight="light" className="text-violet-300" />
                  <span>{ctfCount.toLocaleString('id-ID')} CTF</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tools')}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-medium transition-all cursor-pointer"
                >
                  <Wrench size={15} weight="light" className="text-sky-300" />
                  <span>{toolsCount.toLocaleString('id-ID')} Tools</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('breach-news')}
                  className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 px-4 py-2.5 text-xs sm:text-sm font-medium transition-all cursor-pointer"
                >
                  <Broadcast size={15} weight="light" />
                  <span>Breach Live</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCsirtId}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-medium transition-all cursor-pointer"
                >
                  <Certificate size={15} weight="light" className="text-emerald-300" />
                  <span>CSIRT ID</span>
                </button>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-medium transition-all"
                >
                  <GithubLogo size={15} weight="light" />
                  <span>GitHub</span>
                </a>
              </div>
            </div>

            {/* Right Interactive Archive Telemetry Console */}
            <div className="lg:col-span-5">
              <div className="modern-panel rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-white/[0.07] bg-white/[0.02] flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                    <span className="ml-2 font-mono-code text-[11px] text-zinc-400">
                      hunters-archive — status
                    </span>
                  </div>
                  <kbd className="rounded border border-white/[0.1] bg-[#09090B] px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400">
                    Ctrl K
                  </kbd>
                </div>

                <div className="p-5 space-y-4">
                  <button
                    type="button"
                    onClick={onOpenSearch}
                    className="w-full flex items-center gap-2.5 rounded-lg border border-white/[0.1] bg-[#09090B] hover:border-emerald-500/40 px-3.5 py-2.5 text-left text-xs text-zinc-400 transition-colors cursor-pointer"
                  >
                    <MagnifyingGlass size={15} weight="light" className="text-emerald-400 shrink-0" />
                    <span className="truncate">
                      Cari XSS, SSRF, CVE-2026, #639684, Nuclei, TCP1P...
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2.5 font-mono-code">
                    <button
                      type="button"
                      onClick={() => onNavigateTab('vault')}
                      className="rounded-lg border border-white/[0.07] bg-[#09090B]/90 hover:border-white/[0.16] p-3 text-left transition-colors cursor-pointer"
                    >
                      <span className="text-[10px] uppercase text-zinc-500 block">Write-Ups Unik</span>
                      <span className="text-lg font-semibold text-white tabular-nums">
                        {totalWriteups.toLocaleString('id-ID')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenVaultSource('hackerone')}
                      className="rounded-lg border border-white/[0.07] bg-[#09090B]/90 hover:border-emerald-500/35 p-3 text-left transition-colors cursor-pointer"
                    >
                      <span className="text-[10px] uppercase text-zinc-500 block">Full In-App</span>
                      <span className="text-lg font-semibold text-emerald-400 tabular-nums">
                        {fullOffline.toLocaleString('id-ID')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenVaultSource('ctf')}
                      className="rounded-lg border border-white/[0.07] bg-[#09090B]/90 hover:border-violet-500/35 p-3 text-left transition-colors cursor-pointer"
                    >
                      <span className="text-[10px] uppercase text-zinc-500 block">CTF Write-Ups</span>
                      <span className="text-lg font-semibold text-violet-300 tabular-nums">
                        {ctfCount.toLocaleString('id-ID')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('tools')}
                      className="rounded-lg border border-white/[0.07] bg-[#09090B]/90 hover:border-sky-500/35 p-3 text-left transition-colors cursor-pointer"
                    >
                      <span className="text-[10px] uppercase text-zinc-500 block">Security Tools</span>
                      <span className="text-lg font-semibold text-sky-300 tabular-nums">
                        {toolsCount.toLocaleString('id-ID')}
                      </span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
                    <span>
                      CVE KEV: <strong className="text-zinc-200">{cveCount.toLocaleString('id-ID')}</strong>
                    </span>
                    <span>
                      Bounty: <strong className="text-zinc-200">{bountyCount.toLocaleString('id-ID')}</strong>
                    </span>
                    <span className="text-emerald-400">0 duplikat</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Module Modern Bento Hub */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="font-mono-code text-[11px] uppercase tracking-widest text-emerald-400/90">
              MODUL EKOSISTEM
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Semua Sumber Riset dalam Satu Platform
            </h2>
          </div>
          <p className="text-xs text-zinc-500 font-mono-code">
            Terindeks · Terdeduplikasi · Siap Eksplorasi
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={mod.action}
                className="group modern-panel modern-card rounded-xl p-5 sm:p-6 text-left flex flex-col justify-between gap-5 cursor-pointer"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${mod.accent}`}>
                      <Icon size={20} weight="light" />
                    </div>
                    <span className="rounded-full border border-white/[0.09] bg-[#09090B] px-2.5 py-0.5 font-mono-code text-[11px] text-zinc-300">
                      {mod.badge}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-semibold text-zinc-100 group-hover:text-white">
                      {mod.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 font-mono-code text-xs text-zinc-300 group-hover:text-white">
                  <span>{mod.cta}</span>
                  <ArrowUpRight size={13} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Visual Write-Ups Showcase */}
      {featuredLabs.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="font-mono-code text-[11px] uppercase tracking-widest text-sky-400/90">
                VISUAL WRITE-UPS &amp; DEEP POC
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                Sorotan Riset Lengkap In-App
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenVaultSource('labs')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] px-3.5 py-2 font-mono-code text-xs text-zinc-200 transition-colors cursor-pointer self-start sm:self-auto"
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

      {/* Modern Creator Spotlight — Naura Ghifari Azhar */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="modern-panel hero-horizon rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl border border-white/[0.14] bg-[#09090B] flex items-center justify-center shrink-0 text-white font-display font-semibold text-base shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              NGA
            </div>
            <div className="space-y-1.5">
              <p className="font-mono-code text-[10px] uppercase tracking-widest text-emerald-400">
                CREATOR &amp; ARCHIVE ARCHITECT
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                Naura Ghifari Azhar
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
                Mengenal sosok pembuat platform ini, visi arsitektur zero-duplicate, serta stack
                engineering yang membangun pustaka ribuan write-up, CTF, tools, dan CVE ini.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('creator')}
            className="inline-flex items-center gap-2 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 self-start md:self-center"
          >
            <UserCircle size={16} weight="light" />
            <span>Halaman Pembuat Web</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
      </section>
    </div>
  );
}

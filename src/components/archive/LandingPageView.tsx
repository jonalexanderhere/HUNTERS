import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowSquareOut,
  ArrowUpRight,
  BookOpenText,
  Broadcast,
  Certificate,
  FlagBanner,
  GithubLogo,
  MagnifyingGlass,
  Target,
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

const AGGREGATED_SOURCE_GROUPS: {
  group: string;
  items: { name: string; url: string }[];
}[] = [
  {
    group: 'Write-Ups & Research Labs',
    items: [
      { name: 'LampungCySec Writeups', url: 'https://www.lampungcysec.id/id/writeups' },
      { name: 'HexBrain Open Data', url: 'https://hexbrainai.com/' },
      { name: 'HackerOne Hacktivity', url: 'https://hackerone.com/hacktivity' },
      { name: 'PentesterLand Writeups', url: 'https://pentester.land/writeups/' },
      { name: 'PayloadsAllTheThings', url: 'https://github.com/swisskyrepo/PayloadsAllTheThings' },
      { name: 'InfoSec Write-Ups (Medium)', url: 'https://infosecwriteups.com/' },
      { name: 'PortSwigger Research', url: 'https://portswigger.net/research' },
      { name: 'Google Project Zero', url: 'https://googleprojectzero.blogspot.com/' },
      { name: 'GitHub Security Lab', url: 'https://securitylab.github.com/' },
      { name: 'Trail of Bits Blog', url: 'https://blog.trailofbits.com/' },
      { name: 'Assetnote Research', url: 'https://www.assetnote.io/resources/research' },
      { name: 'Synacktiv Publications', url: 'https://www.synacktiv.com/publications' },
      { name: 'Doyensec Research', url: 'https://blog.doyensec.com/' },
    ],
  },
  {
    group: 'CTF Competition Repos (2014–2026)',
    items: [
      { name: 'HTB Cyber Apocalypse 2026', url: 'https://github.com/hackthebox/cyber-apocalypse-ctf-2026' },
      { name: 'HTB Business CTF', url: 'https://github.com/hackthebox/business-ctf-2025' },
      { name: 'TCP1P CTF', url: 'https://github.com/TCP1P' },
      { name: 'Project Sekai CTF', url: 'https://github.com/project-sekai-ctf' },
      { name: 'DownUnderCTF', url: 'https://github.com/DownUnderCTF' },
      { name: 'XDSEC MoeCTF 2026', url: 'https://github.com/XDSEC/MoeCTF_2026' },
      { name: 'MapleBacon (UBC CTF)', url: 'https://github.com/ubcctf' },
      { name: 'CTFtime Writeups', url: 'https://ctftime.org/writeups' },
    ],
  },
  {
    group: 'Security & Pentest Tools (28 Sumber)',
    items: [
      { name: 'BugBountyDirectory Tools', url: 'https://www.bugbountydirectory.com/tools' },
      { name: 'Awesome BugBounty Tools', url: 'https://github.com/vavkamil/awesome-bugbounty-tools' },
      { name: 'Awesome Pentest', url: 'https://github.com/enaqx/awesome-pentest' },
      { name: 'Awesome OSINT', url: 'https://github.com/jivoi/awesome-osint' },
      { name: 'Awesome CTF', url: 'https://github.com/apsdehal/awesome-ctf' },
      { name: 'Awesome Web Security', url: 'https://github.com/qazbnm456/awesome-web-security' },
      { name: 'Awesome Red Teaming', url: 'https://github.com/yeyintminthuhtut/Awesome-Red-Teaming' },
      { name: 'Awesome Threat Intel', url: 'https://github.com/hslatman/awesome-threat-intelligence' },
      { name: 'Awesome Blue Team', url: 'https://github.com/fabacab/awesome-cybersecurity-blueteam' },
      { name: 'WiFi Arsenal', url: 'https://github.com/0x90/wifi-arsenal' },
      { name: 'Awesome Malware Analysis', url: 'https://github.com/rshipp/awesome-malware-analysis' },
      { name: 'Awesome AI Security', url: 'https://github.com/ottosulin/awesome-ai-security' },
      { name: 'Awesome Cloud Security', url: 'https://github.com/4ndersonLin/awesome-cloud-security' },
      { name: 'Awesome Web3 Security', url: 'https://github.com/Anugrahsr/Awesome-web3-Security' },
    ],
  },
  {
    group: 'Berita Breach Realtime (ID & Global)',
    items: [
      { name: 'Detik Inet Security', url: 'https://inet.detik.com/security' },
      { name: 'CNN Indonesia Teknologi', url: 'https://www.cnnindonesia.com/teknologi' },
      { name: 'CNBC Indonesia Tech', url: 'https://www.cnbcindonesia.com/tech' },
      { name: 'Antara Tekno', url: 'https://www.antaranews.com/tekno' },
      { name: 'The Hacker News', url: 'https://thehackernews.com/' },
      { name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/' },
      { name: 'Dark Reading', url: 'https://www.darkreading.com/' },
      { name: 'SecurityWeek', url: 'https://www.securityweek.com/' },
      { name: 'The Record', url: 'https://therecord.media/' },
      { name: 'Krebs on Security', url: 'https://krebsonsecurity.com/' },
      { name: 'DataBreaches.net', url: 'https://www.databreaches.net/' },
      { name: 'RansomWatch / Ransomware.live', url: 'https://www.ransomware.live/' },
    ],
  },
  {
    group: 'CVE, Program Bounty & CSIRT Indonesia',
    items: [
      { name: 'CISA KEV Catalog', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
      { name: 'CISA Advisories', url: 'https://www.cisa.gov/news-events/cybersecurity-advisories' },
      { name: 'FIRST.org EPSS', url: 'https://www.first.org/epss/' },
      { name: 'NVD NIST', url: 'https://nvd.nist.gov/' },
      { name: 'BugBountyDirectory Programs', url: 'https://www.bugbountydirectory.com/programs' },
      { name: 'BSSN / Id-SIRTII Indonesia', url: 'https://www.bssn.go.id/' },
      { name: 'CSIRT-Tld Directory', url: 'https://github.com/Rhyru9/CSIRT-Tld' },
      { name: 'CSIRT Indo Gov Directory', url: 'https://github.com/atoz-chevara/csirt-indo-gov' },
      { name: 'HUNTERS GitHub Repository', url: GITHUB_REPO_URL },
    ],
  },
];

function SimpleLabCard({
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
      className="group rounded-2xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] hover:bg-[#14141A] overflow-hidden text-left flex flex-col justify-between transition-colors cursor-pointer"
    >
      <div>
        {article.coverImage && !imgErr && (
          <div className="h-36 w-full bg-[#09090B] overflow-hidden border-b border-white/[0.06] flex items-center justify-center p-2">
            <img
              src={article.coverImage}
              alt={article.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="max-h-full max-w-full object-contain rounded opacity-90 group-hover:opacity-100 transition-opacity"
            />
          </div>
        )}
        <div className="p-5 space-y-2">
          <p className="font-mono-code text-[11px] text-zinc-500">
            {article.sourceBadge} · {article.readingMinutes} mnt baca
          </p>
          <h3 className="font-display text-base font-medium text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
            {article.title}
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">{article.excerpt}</p>
        </div>
      </div>

      <div className="px-5 py-3 border-t border-white/[0.05] flex items-center justify-between gap-3 font-mono-code text-[11px] text-zinc-400">
        <span className="truncate min-w-0 flex-1">{article.author}</span>
        <span className="inline-flex items-center gap-1 text-zinc-200 group-hover:text-emerald-300 shrink-0">
          Baca
          <ArrowUpRight size={12} weight="light" />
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
    return [...withPhotos, ...others].slice(0, 4);
  }, [labArticles]);

  const latestNews = useMemo(() => {
    const items = breachNews?.items ?? [];
    const idPhoto = items.find((x) => x.region === 'indonesia' && Boolean(x.coverImage));
    const globalPhotos = items.filter(
      (x) => x.region === 'global' && Boolean(x.coverImage) && x.id !== idPhoto?.id
    );
    return [
      ...(globalPhotos[0] ? [globalPhotos[0]] : []),
      ...(idPhoto ? [idPhoto] : []),
      ...(globalPhotos[1] ? [globalPhotos[1]] : []),
    ].slice(0, 3);
  }, [breachNews]);

  const totalWriteups = manifest?.totalWriteups ?? 25208;
  const fullOffline = manifest?.fullOfflineCount ?? 10309;
  const ctfCount = manifest?.ctfFullCount ?? 2612;
  const cveCount = cveBundle?.cves.length ?? 1834;
  const bountyCount = bountyDirectory?.totalPrograms ?? 1158;
  const csirtCount = csirtBundle?.totalCsirts ?? 279;
  const breachCount = breachNews?.totalItems ?? 331;
  const toolsCount = toolsBundle?.totalTools ?? 5322;

  const sections = [
    {
      title: 'Write-Up Vault & Medium 2026',
      meta: `${totalWriteups.toLocaleString('id-ID')} write-ups`,
      desc: 'Laporan HackerOne, Medium 2026, LampungCySec, PentesterLand, dan Lab PoC lengkap dengan screenshot terbaca langsung di web.',
      icon: BookOpenText,
      action: () => onOpenVaultSource('lampungcysec'),
    },
    {
      title: 'Berita Breach Dunia & Indonesia',
      meta: `${breachCount} live`,
      desc: 'Pantau dan baca artikel penuh beserta foto editorial dari Detik Security, CNN/CNBC ID, The Hacker News, BleepingComputer, CISA & RansomWatch.',
      icon: Broadcast,
      action: () => onNavigateTab('breach-news'),
    },
    {
      title: 'CTF Competition (2014–2026)',
      meta: `${ctfCount.toLocaleString('id-ID')} write-ups`,
      desc: 'Pembahasan Web, Pwn, Crypto, Reverse & Forensics dari 32 repositori CTF dunia termasuk HTB Cyber Apocalypse 2026 & TCP1P.',
      icon: FlagBanner,
      action: () => onOpenVaultSource('ctf'),
    },
    {
      title: 'CSIRT Indonesia (Email & Sertifikat)',
      meta: `${csirtCount} instansi`,
      desc: 'Direktori CSIRT Kementerian, Pemda, Universitas & BUMN lengkap email resmi, PGP key, sertifikat apresiasi, dan template laporan.',
      icon: Certificate,
      action: onOpenCsirtId,
    },
    {
      title: 'Security & Pentest Tools',
      meta: `${toolsCount.toLocaleString('id-ID')} tools`,
      desc: 'Direktori ribuan tools Recon, OSINT, Scanner, Fuzzing, Red Team, WiFi, AI Security, Reverse & Web3 lengkap CLI siap salin.',
      icon: Wrench,
      action: () => onNavigateTab('tools'),
    },
    {
      title: 'Program Bug Bounty & CVE KEV',
      meta: `${bountyCount.toLocaleString('id-ID')} bounty · ${cveCount.toLocaleString('id-ID')} CVE`,
      desc: `Dossier program bounty (SLA, reward tier, scope .txt) + CISA KEV/EPSS + ${catalog?.topicCount ?? 64} modul payload.`,
      icon: Target,
      action: onOpenBountySources,
    },
  ];

  return (
    <div className="min-h-[100dvh] pb-24">
      {/* 1. Clean Simple Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 sm:pt-24 pb-16 space-y-8">
        <div className="max-w-3xl space-y-5">
          <p className="font-mono-code text-xs text-emerald-400">
            HUNTERS // SECURITY RESEARCH ARCHIVE
          </p>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-medium tracking-[-0.03em] text-white leading-[1.08]">
            Pustaka Write-Up, CTF, Berita Breach &amp; Tools Keamanan.
          </h1>

          <p className="text-base text-zinc-400 leading-[1.75] max-w-2xl">
            Satu tempat yang bersih dan nyaman dibaca untuk mempelajari ribuan write-up bug bounty
            &amp; CTF, memantau berita kebocoran data Dunia &amp; Indonesia secara realtime, serta
            mengakses ribuan security tools dan direktori CSIRT Indonesia.
          </p>
        </div>

        {/* Simple Search Trigger + Clean Primary Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-2xl">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex-1 flex items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#101014] hover:border-white/[0.2] px-4 py-3 text-left text-sm text-zinc-400 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 truncate">
              <MagnifyingGlass size={16} weight="light" className="text-zinc-400 shrink-0" />
              <span className="truncate">Cari XSS, SSRF, CVE-2026, #639684, CSIRT...</span>
            </span>
            <kbd className="font-mono-code text-[11px] text-zinc-500 shrink-0">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('vault')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 px-5 py-3 text-sm font-medium transition-colors cursor-pointer shrink-0"
          >
            <span>Buka Write-Ups</span>
            <ArrowRight size={15} weight="light" />
          </button>
        </div>

        {/* Simple Single-Row Numbers */}
        <div className="pt-6 border-t border-white/[0.07] grid grid-cols-2 sm:grid-cols-4 gap-6 font-mono-code">
          <div>
            <p className="text-2xl font-display font-medium text-white tabular-nums">
              {totalWriteups.toLocaleString('id-ID')}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">Write-Ups Unik</p>
          </div>
          <div>
            <p className="text-2xl font-display font-medium text-emerald-300 tabular-nums">
              {fullOffline.toLocaleString('id-ID')}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">Full Baca di Web</p>
          </div>
          <div>
            <p className="text-2xl font-display font-medium text-white tabular-nums">
              {toolsCount.toLocaleString('id-ID')}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">Security Tools</p>
          </div>
          <div>
            <p className="text-2xl font-display font-medium text-white tabular-nums">
              {csirtCount.toLocaleString('id-ID')}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">CSIRT Indonesia</p>
          </div>
        </div>
      </section>

      {/* 2. Latest Visual Breach News Strip */}
      {latestNews.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 border-t border-white/[0.07] space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
              <h2 className="font-display text-xl sm:text-2xl font-medium text-white">
                Berita Breach Terkini
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('breach-news')}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <span>Lihat semua ({breachCount})</span>
              <ArrowUpRight size={13} weight="light" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {latestNews.map((news) => (
              <button
                key={news.id}
                type="button"
                onClick={() => onNavigateTab('breach-news')}
                className="group rounded-2xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] hover:bg-[#14141A] overflow-hidden text-left flex flex-col justify-between transition-colors cursor-pointer"
              >
                <div>
                  {news.coverImage && (
                    <div className="h-44 w-full bg-[#09090B] overflow-hidden border-b border-white/[0.06]">
                      <img
                        src={news.coverImage}
                        alt={news.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                      />
                    </div>
                  )}
                  <div className="p-5 space-y-2">
                    <p className="font-mono-code text-[11px] text-zinc-500">
                      <span className={news.region === 'indonesia' ? 'text-rose-300' : 'text-sky-300'}>
                        {news.region === 'indonesia' ? 'Indonesia' : 'Global'}
                      </span>{' '}
                      · {news.source}
                    </p>
                    <h3 className="font-display text-base font-medium text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
                      {news.title}
                    </h3>
                  </div>
                </div>
                <div className="px-5 pb-4 font-mono-code text-[11px] text-zinc-400 group-hover:text-emerald-300 inline-flex items-center gap-1">
                  <span>Baca</span>
                  <ArrowUpRight size={12} weight="light" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. Simple Clean Directory Grid */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 border-t border-white/[0.07] space-y-6">
        <h2 className="font-display text-xl sm:text-2xl font-medium text-white">
          Jelajahi Pustaka
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <button
                key={sec.title}
                type="button"
                onClick={sec.action}
                className="group rounded-2xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] hover:bg-[#14141A] p-5 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Icon size={18} weight="light" className="text-zinc-300" />
                    <span className="font-mono-code text-[11px] text-zinc-500">{sec.meta}</span>
                  </div>
                  <h3 className="font-display text-base font-medium text-zinc-100 group-hover:text-white">
                    {sec.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{sec.desc}</p>
                </div>

                <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-400 group-hover:text-white transition-colors">
                  <span>Buka</span>
                  <ArrowUpRight size={12} weight="light" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Featured Visual Write-Ups */}
      {featuredLabs.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 border-t border-white/[0.07] space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl sm:text-2xl font-medium text-white">
              Pilihan Write-Up &amp; PoC
            </h2>
            <button
              type="button"
              onClick={() => onOpenVaultSource('labs')}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <span>Semua Lab PoC</span>
              <ArrowUpRight size={13} weight="light" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredLabs.map((art) => (
              <SimpleLabCard
                key={art.slug}
                article={art}
                onOpen={() => onOpenLabArticle(art.slug, art.shard)}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. Seluruh Sumber Data & Tautan Resmi */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 border-t border-white/[0.07] space-y-6">
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-medium text-white">
            Seluruh Sumber Data &amp; Referensi Resmi
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            Daftar lengkap seluruh portal, repositori, dan media intelijen publik yang diagregasi di
            platform ini beserta tautan resminya.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {AGGREGATED_SOURCE_GROUPS.map((grp) => (
            <div
              key={grp.group}
              className="rounded-2xl border border-white/[0.075] bg-[#101014] p-5 space-y-3"
            >
              <h3 className="font-mono-code text-[11px] uppercase tracking-[0.12em] text-emerald-400 pb-2 border-b border-white/[0.06]">
                {grp.group}
              </h3>
              <ul className="space-y-1.5">
                {grp.items.map((src) => (
                  <li key={src.url + src.name}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 -mx-2 text-xs text-zinc-300 hover:text-white hover:bg-white/[0.04] transition-colors"
                    >
                      <span className="truncate">{src.name}</span>
                      <ArrowSquareOut
                        size={12}
                        weight="light"
                        className="text-zinc-500 group-hover:text-emerald-300 shrink-0"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Creator Profile Strip with Real Portrait — Naura Ghifari Azhar */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 border-t border-white/[0.07]">
        <div className="rounded-2xl border border-white/[0.075] bg-[#101014] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src="/creator-naura.jpg"
              alt="Naura Ghifari Azhar"
              loading="lazy"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover object-[50%_58%] border border-white/[0.14] shrink-0"
            />
            <div className="space-y-1">
              <p className="font-mono-code text-[10px] uppercase tracking-[0.16em] text-emerald-400">
                CREATOR &amp; ARCHIVE ARCHITECT
              </p>
              <h3 className="font-display text-lg sm:text-xl font-medium text-white">
                Naura Ghifari Azhar
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
                Dirancang dan dibangun oleh Naura Ghifari Azhar untuk komunitas riset keamanan, bug
                bounty hunter, dan pemain CTF Indonesia.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('creator')}
              className="rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 px-4 py-2 text-xs font-medium transition-colors cursor-pointer"
            >
              Profil Creator
            </button>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#09090B] hover:border-white/[0.2] px-3.5 py-2 text-xs text-zinc-200 transition-colors"
            >
              <GithubLogo size={14} weight="light" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

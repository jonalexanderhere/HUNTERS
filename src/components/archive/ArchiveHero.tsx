import {
  ArrowUpRight,
  Books,
  Buildings,
  DownloadSimple,
  Fire,
  Flask,
  MagnifyingGlass,
  ShieldCheck,
  ShieldWarning,
  Shuffle,
  Sparkle,
} from '@phosphor-icons/react';
import { ARCHIVE_CATEGORIES } from '../../lib/archiveApi';
import type { ArchiveCatalog, ArchiveCategory, PortalTab } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';

interface ArchiveHeroProps {
  catalog: ArchiveCatalog | null;
  labArticleCount: number;
  labPocCount: number;
  communityCount: number;
  disclosedFullCount: number;
  selectedCategory: ArchiveCategory;
  searchQuery: string;
  onSelectCategory: (cat: ArchiveCategory) => void;
  onSearchChange: (q: string) => void;
  onOpenCommandSearch: () => void;
  onExploreTopics: () => void;
  onOpenRandomTopic: () => void;
  onSelectTab: (tab: PortalTab) => void;
}

export function ArchiveHero({
  catalog,
  labArticleCount,
  labPocCount,
  communityCount,
  disclosedFullCount,
  selectedCategory,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onOpenCommandSearch,
  onExploreTopics,
  onOpenRandomTopic,
  onSelectTab,
}: ArchiveHeroProps) {
  const topicCount = catalog?.topicCount ?? 64;
  const passageCount = catalog?.passageCount ?? 1123;
  const codeBlockCount = catalog?.codeBlockCount ?? 1218;

  return (
    <section
      id="overview"
      className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden"
    >
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Split + Asymmetrical Bento Architecture */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <Reveal>
                <div className="mb-6 flex items-center gap-3.5">
                  <img
                    src="/logo-h-monogram.png"
                    alt="HUNTERS H Monogram"
                    className="h-10 w-10 sm:h-11 sm:w-11 object-contain brightness-125 saturate-115"
                  />
                  <span className="h-7 w-px bg-white/10" />
                  <img
                    src="/logo-hunters.webp"
                    alt="HUNTERS by PhoenixCysec"
                    className="h-9 sm:h-11 w-auto object-contain brightness-150 saturate-125 mix-blend-lighten"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Eyebrow tone="crimson">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                    UNIFIED SECURITY RESEARCH &amp; POC ARCHIVE
                  </Eyebrow>
                  <Eyebrow tone="emerald">
                    6 KOLEKSI TERPADU · 10.000+ WRITE-UP
                  </Eyebrow>
                </div>
              </Reveal>

              <Reveal delayMs={70}>
                <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.35rem] font-medium tracking-[-0.032em] leading-[1.02] text-metallic">
                  Arsip Kumpulan{' '}
                  <span className="text-crimson-glow">
                    Write-Up Lengkap &amp; Eksploit PoC.
                  </span>
                </h1>
              </Reveal>

              <Reveal delayMs={130}>
                <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-zinc-400">
                  Pusat referensi keamanan ofensif modern yang menggabungkan{' '}
                  <span className="text-zinc-100 font-medium">
                    {passageCount.toLocaleString('id-ID')} bab Payloads &amp; Teknik
                  </span>
                  ,{' '}
                  <span className="text-zinc-100 font-medium">
                    {labArticleCount || 214} artikel riset &amp; PoC penuh
                  </span>{' '}
                  dari 7 lab keamanan dunia (Doyensec, watchTowr, GitHub SecLab, Project
                  Zero, Trail of Bits, Code White),{' '}
                  <span className="text-zinc-100 font-medium">
                    {disclosedFullCount || 431}+ laporan HackerOne full-text
                  </span>
                  , serta{' '}
                  <span className="text-zinc-100 font-medium">
                    {(communityCount || 6421).toLocaleString('id-ID')} arsip komunitas
                  </span>
                  .
                </p>
              </Reveal>
            </div>

            {/* Machined Double-Bezel Search Bar */}
            <Reveal delayMs={190} className="space-y-4">
              <div className="p-1.5 rounded-[1.75rem] bg-white/[0.04] ring-1 ring-white/[0.1] shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                <div className="relative flex items-center rounded-[calc(1.75rem-0.375rem)] bg-[#09090E] shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]">
                  <MagnifyingGlass
                    size={19}
                    weight="light"
                    className="ml-4 sm:ml-5 text-rose-400 shrink-0"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Filter cepat 64 modul atau cari teknik (mis. IDOR, OAuth, SSRF, GraphQL, JWT)..."
                    className="w-full bg-transparent px-3.5 py-3.5 text-sm sm:text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      className="mr-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] px-3 py-1 font-mono-code text-[11px] text-zinc-300 cursor-pointer"
                    >
                      Reset
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenCommandSearch}
                      className="hidden sm:inline-flex items-center gap-1.5 mr-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] ring-1 ring-white/[0.1] px-3.5 py-1.5 font-mono-code text-[11px] text-zinc-200 shrink-0 cursor-pointer"
                    >
                      <span>Spotlight</span>
                      <kbd className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-zinc-400">
                        Ctrl+K
                      </kbd>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ARCHIVE_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => onSelectCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                        active
                          ? 'bg-[#F4F4F0] text-[#050505] font-semibold shadow-sm'
                          : 'bg-white/[0.035] text-zinc-400 ring-1 ring-white/[0.08] hover:bg-white/[0.08] hover:text-zinc-100'
                      }`}
                    >
                      {cat === 'All' ? 'Semua Kategori' : cat}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <IslandButton variant="primary" onClick={() => onSelectTab('labs')}>
                  Buka Full Lab Write-Ups &amp; PoC
                </IslandButton>
                <IslandButton
                  variant="secondary"
                  onClick={onExploreTopics}
                  icon={<Books size={15} weight="light" />}
                >
                  64 Modul Payloads
                </IslandButton>
                <IslandButton
                  variant="ghost"
                  onClick={onOpenRandomTopic}
                  icon={<Shuffle size={15} weight="light" />}
                >
                  Acak
                </IslandButton>
              </div>
            </Reveal>
          </div>

          {/* Right Column: Asymmetrical Bento Hub Switcher */}
          <Reveal delayMs={160} className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Featured Card: External Research Labs & Full PoC */}
            <BezelCard
              interactive
              glow="crimson"
              onClick={() => onSelectTab('labs')}
              className="sm:col-span-2"
              innerClassName="p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 text-rose-200 ring-1 ring-rose-500/30 px-3 py-1 font-mono-code text-[10px] uppercase tracking-wider">
                  <Sparkle size={12} weight="fill" />
                  NEW · MULTI-LAB RESEARCH &amp; POC
                </span>
                <span className="w-8 h-8 rounded-full bg-white/[0.07] flex items-center justify-center text-zinc-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">
                  <ArrowUpRight size={15} weight="light" />
                </span>
              </div>

              <div>
                <div className="flex items-baseline gap-3">
                  <p className="font-display text-3xl sm:text-4xl font-semibold text-zinc-100 tabular-nums">
                    {labArticleCount || 214}
                  </p>
                  <span className="font-mono-code text-xs text-emerald-300">
                    + {(labPocCount || 1196).toLocaleString('id-ID')} blok kode PoC
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-zinc-200">
                  Full Write-Ups dari Doyensec, watchTowr, GitHub SecLab, Project Zero &amp; Trail of Bits
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  Dilengkapi {(communityCount || 6421).toLocaleString('id-ID')} indeks write-up bug bounty PentesterLand.
                </p>
              </div>
            </BezelCard>

            {/* Bug Bounty Reports Hub Card */}
            <BezelCard
              interactive
              glow="emerald"
              onClick={() => onSelectTab('reports')}
              innerClassName="p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between">
                <ShieldWarning size={20} weight="light" className="text-emerald-300" />
                <ArrowUpRight
                  size={14}
                  weight="light"
                  className="text-zinc-500 group-hover:text-white transition-colors"
                />
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                  {disclosedFullCount || 431}+
                </p>
                <p className="text-xs font-medium text-zinc-200 mt-0.5">
                  Full HackerOne WU
                </p>
                <span className="font-mono-code text-[11px] text-zinc-500">
                  2.552 laporan · 18 kelas
                </span>
              </div>
            </BezelCard>

            {/* Bypass Library Hub Card */}
            <BezelCard
              interactive
              glow="sky"
              onClick={() => onSelectTab('bypasses')}
              innerClassName="p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between">
                <ShieldCheck size={20} weight="light" className="text-sky-300" />
                <ArrowUpRight
                  size={14}
                  weight="light"
                  className="text-zinc-500 group-hover:text-white transition-colors"
                />
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                  18
                </p>
                <p className="text-xs font-medium text-zinc-200 mt-0.5">
                  Bypass Libraries
                </p>
                <span className="font-mono-code text-[11px] text-zinc-500">
                  WAF, CSP, 2FA, CORS, SSO
                </span>
              </div>
            </BezelCard>

            {/* CVE Checks & Programs Compact Strip */}
            <BezelCard
              interactive
              onClick={() => onSelectTab('cves')}
              innerClassName="p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-2xl bg-rose-500/12 ring-1 ring-rose-500/25 flex items-center justify-center text-rose-300">
                  <Fire size={18} weight="light" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-zinc-100">CVE &amp; PoC Checks</p>
                  <span className="font-mono-code text-[10px] text-zinc-500">
                    KEV · EPSS · Nuclei
                  </span>
                </div>
              </div>
              <ArrowUpRight size={14} weight="light" className="text-zinc-400" />
            </BezelCard>

            <BezelCard
              interactive
              onClick={() => onSelectTab('programs')}
              innerClassName="p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-2xl bg-violet-500/12 ring-1 ring-violet-500/25 flex items-center justify-center text-violet-300">
                  <Buildings size={18} weight="light" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-zinc-100">430 Programs</p>
                  <span className="font-mono-code text-[10px] text-zinc-500">
                    Bounties &amp; Subdomains
                  </span>
                </div>
              </div>
              <ArrowUpRight size={14} weight="light" className="text-zinc-400" />
            </BezelCard>
          </Reveal>
        </div>

        {/* Bottom Machined Dataset & Export Bar */}
        <Reveal delayMs={240}>
          <BezelCard className="mt-12" innerClassName="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono-code text-xs text-zinc-400">
              <span className="inline-flex items-center gap-2 text-zinc-200">
                <Flask size={15} weight="light" className="text-rose-400" />
                {topicCount} Modul Payloads · {codeBlockCount.toLocaleString('id-ID')} Snippet
              </span>
              <span className="hidden sm:inline text-white/15">|</span>
              <span>Seluruh dataset bersih siap diunduh untuk riset offline</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { href: '/archive/writeups-full.json', dl: 'hunters-payloads-full.json', label: 'Payloads .JSON' },
                { href: '/archive/lab-writeups-index.json', dl: 'hunters-lab-writeups.json', label: 'Lab WU .JSON' },
                { href: '/archive/archive-export.csv', dl: 'hunters-writeups.csv', label: 'Dataset .CSV' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  download={item.dl}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.045] hover:bg-white/[0.1] ring-1 ring-white/[0.09] px-3.5 py-1.5 font-mono-code text-[11px] text-zinc-200 transition-colors"
                >
                  <DownloadSimple size={13} weight="light" />
                  <span>{item.label}</span>
                </a>
              ))}
            </div>
          </BezelCard>
        </Reveal>
      </div>
    </section>
  );
}

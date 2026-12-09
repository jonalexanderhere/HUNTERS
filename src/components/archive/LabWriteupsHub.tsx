import { useMemo, useState } from 'react';
import {
  ArrowSquareOut,
  ArrowUpRight,
  Clock,
  Flask,
  Globe,
  MagnifyingGlass,
  Sparkle,
  TerminalWindow,
} from '@phosphor-icons/react';
import type {
  CommunityWriteupsBundle,
  LabWriteupsIndexBundle,
} from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';

interface LabWriteupsHubProps {
  labBundle: LabWriteupsIndexBundle | null;
  communityBundle: CommunityWriteupsBundle | null;
  loading: boolean;
  onOpenLabArticle: (slug: string, shard?: number) => void;
}

export function LabWriteupsHub({
  labBundle,
  communityBundle,
  loading,
  onOpenLabArticle,
}: LabWriteupsHubProps) {
  const [subView, setSubView] = useState<'full-labs' | 'community-index'>('full-labs');
  const [selectedSource, setSelectedSource] = useState<string>('All');
  const [onlyWithPoc, setOnlyWithPoc] = useState<boolean>(false);
  const [query, setQuery] = useState('');
  const [communityLimit, setCommunityLimit] = useState(60);

  const articles = labBundle?.articles ?? [];
  const sourcesMap = labBundle?.sources ?? {};
  const sourceNames = useMemo(
    () => ['All', ...Object.keys(sourcesMap)],
    [sourcesMap]
  );

  const spotlightArticle = useMemo(
    () => articles.find((a) => a.codeCount >= 3) ?? articles[0] ?? null,
    [articles]
  );

  const filteredLabArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (selectedSource !== 'All' && a.sourceBadge !== selectedSource) return false;
      if (onlyWithPoc && !a.hasPoc) return false;
      if (!q) return true;
      const hay = `${a.title} ${a.source} ${a.author} ${a.excerpt} ${a.cves.join(' ')} ${a.tags.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [articles, selectedSource, onlyWithPoc, query]);

  const communityItems = communityBundle?.items ?? [];
  const filteredCommunity = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return communityItems;
    return communityItems.filter((item) =>
      `${item.title} ${item.programs.join(' ')} ${item.bugs.join(' ')} ${item.authors.join(' ')} ${item.bounty}`.toLowerCase().includes(q)
    );
  }, [communityItems, query]);

  return (
    <section className="pt-28 pb-28 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
      {/* Editorial Split + Asymmetrical Bento Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <Reveal className="lg:col-span-7 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <Eyebrow tone="crimson">
                <Sparkle size={12} weight="fill" className="text-rose-400" />
                MULTI-LAB FULL WRITE-UPS &amp; POC ARCHIVE
              </Eyebrow>
              <Eyebrow tone="emerald">
                {labBundle?.totalArticles ?? 180}+ FULL ARTICLES ·{' '}
                {(labBundle?.totalPocBlocks ?? 900).toLocaleString('id-ID')} POC BLOCKS
              </Eyebrow>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-medium tracking-[-0.03em] leading-[1.03] text-metallic">
              Riset Kerentanan Lengkap &amp;{' '}
              <span className="text-crimson-glow">Proof-of-Concept Nyata.</span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-2xl">
              Agregasi penuh artikel *deep-dive* teknis dan eksploit PoC dari laboratorium
              riset keamanan terkemuka dunia (<strong className="text-zinc-200">watchTowr Labs</strong>,{' '}
              <strong className="text-zinc-200">Doyensec</strong>,{' '}
              <strong className="text-zinc-200">GitHub Security Lab</strong>,{' '}
              <strong className="text-zinc-200">Google Project Zero</strong>,{' '}
              <strong className="text-zinc-200">Trail of Bits</strong>,{' '}
              <strong className="text-zinc-200">Code White</strong>) ditambah indeks{' '}
              <strong className="text-zinc-200">
                {(communityBundle?.totalCount ?? 6421).toLocaleString('id-ID')} write-up komunitas
              </strong>{' '}
              dari PentesterLand.
            </p>
          </div>

          {spotlightArticle && (
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <IslandButton
                variant="primary"
                onClick={() =>
                  onOpenLabArticle(spotlightArticle.slug, spotlightArticle.shard)
                }
              >
                Baca Riset Pilihan Terbaru
              </IslandButton>
              <button
                type="button"
                onClick={() =>
                  setSubView((v) =>
                    v === 'full-labs' ? 'community-index' : 'full-labs'
                  )
                }
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.12] px-5 py-2.5 text-sm text-zinc-200 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
              >
                <Globe size={16} weight="light" className="text-sky-400" />
                <span>
                  {subView === 'full-labs'
                    ? `Jelajahi ${(communityBundle?.totalCount ?? 6421).toLocaleString('id-ID')} Indeks PentesterLand`
                    : 'Kembali ke Full Lab Write-Ups & PoC'}
                </span>
              </button>
            </div>
          )}
        </Reveal>

        {/* Right Asymmetrical Bento Telemetry */}
        <Reveal delayMs={90} className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {spotlightArticle && (
            <BezelCard
              interactive
              glow="crimson"
              onClick={() =>
                onOpenLabArticle(spotlightArticle.slug, spotlightArticle.shard)
              }
              className="sm:col-span-2"
              innerClassName="p-6 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-rose-300">
                  SPOTLIGHT FULL POC · {spotlightArticle.sourceBadge}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-300 px-2.5 py-0.5 font-mono-code text-[10px]">
                  <TerminalWindow size={12} weight="light" />
                  {spotlightArticle.codeCount} PoC
                </span>
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-medium text-zinc-100 line-clamp-2 group-hover:text-rose-200 transition-colors">
                  {spotlightArticle.title}
                </h2>
                <p className="mt-2 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                  {spotlightArticle.excerpt}
                </p>
              </div>
              <div className="flex items-center justify-between font-mono-code text-[11px] text-zinc-400 pt-2 border-t border-white/[0.06]">
                <span>
                  {spotlightArticle.publishedAt} · {spotlightArticle.readingMinutes} mnt
                </span>
                <span className="inline-flex items-center gap-1 text-zinc-100">
                  Baca Full <ArrowUpRight size={13} weight="light" />
                </span>
              </div>
            </BezelCard>
          )}

          <BezelCard innerClassName="p-5 flex flex-col justify-between gap-2">
            <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              LAB RESEARCH FULL WU
            </span>
            <p className="font-display text-3xl font-semibold text-zinc-100 tabular-nums">
              {labBundle?.totalArticles ?? '—'}
            </p>
            <span className="font-mono-code text-[11px] text-emerald-300">
              Tersimpan penuh di web
            </span>
          </BezelCard>

          <BezelCard innerClassName="p-5 flex flex-col justify-between gap-2">
            <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              PENTESTERLAND INDEX
            </span>
            <p className="font-display text-3xl font-semibold text-zinc-100 tabular-nums">
              {(communityBundle?.totalCount ?? 6421).toLocaleString('id-ID')}
            </p>
            <span className="font-mono-code text-[11px] text-sky-300">
              Bug bounty write-ups global
            </span>
          </BezelCard>
        </Reveal>
      </div>

      {/* Mode Switcher & Live Search Bar */}
      <BezelCard innerClassName="p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="inline-flex rounded-full bg-white/[0.04] ring-1 ring-white/[0.09] p-1 self-start">
            <button
              type="button"
              onClick={() => setSubView('full-labs')}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                subView === 'full-labs'
                  ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Flask size={14} weight="light" />
              <span>Full Lab Write-Ups &amp; PoC ({articles.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('community-index')}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                subView === 'community-index'
                  ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Globe size={14} weight="light" />
              <span>
                PentesterLand Archive (
                {(communityBundle?.totalCount ?? 6421).toLocaleString('id-ID')})
              </span>
            </button>
          </div>

          <div className="relative flex-1 max-w-xl">
            <MagnifyingGlass
              size={16}
              weight="light"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCommunityLimit(60);
              }}
              placeholder={
                subView === 'full-labs'
                  ? 'Cari judul riset, CVE, RCE, SSRF, OAuth, Deserialization, atau nama lab...'
                  : 'Cari dari 6.421 write-up komunitas (program, tipe bug, peneliti, bounty)...'
              }
              className="w-full rounded-full bg-white/[0.035] ring-1 ring-white/[0.1] focus:ring-rose-500/45 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        {subView === 'full-labs' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-1.5">
              {sourceNames.map((src) => {
                const active = selectedSource === src;
                const cnt = src === 'All' ? articles.length : sourcesMap[src] ?? 0;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSelectedSource(src)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-all cursor-pointer ${
                      active
                        ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40 font-medium'
                        : 'bg-white/[0.03] text-zinc-400 ring-1 ring-white/[0.07] hover:text-zinc-100'
                    }`}
                  >
                    <span>{src === 'All' ? 'Semua Sumber Lab' : src}</span>
                    <span className="rounded-full bg-black/40 px-1.5 py-0.2 font-mono-code text-[10px] text-zinc-300">
                      {cnt}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setOnlyWithPoc((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono-code text-xs transition-colors cursor-pointer ${
                onlyWithPoc
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                  : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-100'
              }`}
            >
              <TerminalWindow size={14} weight="light" />
              <span>Hanya dengan Kode PoC</span>
            </button>
          </div>
        )}
      </BezelCard>

      {/* Main Content Area */}
      {loading ? (
        <BezelCard innerClassName="p-16 text-center">
          <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-rose-400 animate-pulse">
            MEMUAT ARSIP WRITE-UP &amp; POC...
          </p>
        </BezelCard>
      ) : subView === 'full-labs' ? (
        filteredLabArticles.length === 0 ? (
          <BezelCard innerClassName="p-12 text-center text-sm text-zinc-400">
            Tidak ditemukan artikel riset yang sesuai dengan filter.
          </BezelCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredLabArticles.map((art) => (
              <BezelCard
                key={art.slug}
                as="article"
                interactive
                onClick={() => onOpenLabArticle(art.slug, art.shard)}
                innerClassName="p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-rose-500/12 text-rose-300 ring-1 ring-rose-500/25 px-3 py-0.5 font-mono-code text-[10px] uppercase tracking-wider">
                      {art.sourceBadge}
                    </span>
                    <div className="flex items-center gap-1.5 font-mono-code text-[10px]">
                      {art.codeCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25 px-2.5 py-0.5">
                          <TerminalWindow size={11} weight="light" />
                          {art.codeCount} PoC
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-zinc-500">
                        <Clock size={11} weight="light" />
                        {art.readingMinutes}m
                      </span>
                    </div>
                  </div>

                  <h3 className="font-display text-xl font-medium tracking-tight text-zinc-100 group-hover:text-rose-200 transition-colors leading-snug">
                    {art.title}
                  </h3>

                  {art.excerpt && (
                    <p className="text-xs sm:text-sm text-zinc-400 line-clamp-3 leading-relaxed">
                      {art.excerpt}
                    </p>
                  )}

                  {(art.cves.length > 0 || art.tags.length > 0) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {art.cves.slice(0, 3).map((cve) => (
                        <span
                          key={cve}
                          className="rounded-md bg-amber-500/12 text-amber-200 ring-1 ring-amber-500/25 px-2 py-0.5 font-mono-code text-[10px]"
                        >
                          {cve}
                        </span>
                      ))}
                      {art.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-white/[0.04] text-zinc-300 ring-1 ring-white/[0.07] px-2 py-0.5 font-mono-code text-[10px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2 font-mono-code text-[11px]">
                  <span className="text-zinc-500 truncate">
                    {art.publishedAt || 'Research'} · {art.author}
                  </span>
                  <span className="inline-flex items-center gap-1 text-zinc-100 font-medium shrink-0 group-hover:translate-x-0.5 transition-transform">
                    <span>Baca Full</span>
                    <ArrowUpRight size={13} weight="light" />
                  </span>
                </div>
              </BezelCard>
            ))}
          </div>
        )
      ) : (
        /* 6,421 PentesterLand Community Write-Ups Explorer */
        <BezelCard innerClassName="p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06] font-mono-code text-xs text-zinc-400">
            <span>
              Menampilkan{' '}
              <strong className="text-zinc-100">
                {Math.min(communityLimit, filteredCommunity.length).toLocaleString('id-ID')}
              </strong>{' '}
              dari{' '}
              <strong className="text-zinc-100">
                {filteredCommunity.length.toLocaleString('id-ID')}
              </strong>{' '}
              write-up bug bounty komunitas
            </span>
            {filteredCommunity.length > communityLimit && (
              <button
                type="button"
                onClick={() => setCommunityLimit((l) => l + 120)}
                className="rounded-full bg-rose-500/15 hover:bg-rose-500/25 ring-1 ring-rose-500/35 px-3.5 py-1 text-[11px] text-rose-200 cursor-pointer"
              >
                Muat +120 Lagi
              </button>
            )}
          </div>

          <div className="divide-y divide-white/[0.05]">
            {filteredCommunity.slice(0, communityLimit).map((cw) => (
              <a
                key={cw.id}
                href={cw.url}
                target="_blank"
                rel="noreferrer"
                className="py-4 px-2 sm:px-3 hover:bg-white/[0.03] rounded-2xl transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {cw.programs.slice(0, 3).map((p, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-rose-500/12 text-rose-300 ring-1 ring-rose-500/25 px-2 py-0.5 font-mono-code text-[10px]"
                      >
                        {p}
                      </span>
                    ))}
                    {cw.bugs.slice(0, 4).map((b, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-white/[0.05] text-zinc-300 px-2 py-0.5 font-mono-code text-[10px]"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                  <h4 className="font-medium text-sm sm:text-base text-zinc-100 group-hover:text-rose-200 transition-colors">
                    {cw.title}
                  </h4>
                  <p className="font-mono-code text-[11px] text-zinc-500">
                    {cw.authors.join(', ')} {cw.publishedAt ? `· ${cw.publishedAt}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3 font-mono-code text-xs shrink-0">
                  {cw.bounty && cw.bounty !== '-' && (
                    <span className="rounded-full bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25 px-3 py-1 font-semibold">
                      {cw.bounty}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-zinc-400 group-hover:text-white">
                    <span>Sumber</span>
                    <ArrowSquareOut size={14} weight="light" />
                  </span>
                </div>
              </a>
            ))}
          </div>

          {filteredCommunity.length > communityLimit && (
            <div className="pt-4 border-t border-white/[0.06] flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setCommunityLimit((l) => l + 120)}
                className="rounded-full bg-white/[0.07] hover:bg-white/[0.12] px-6 py-2.5 text-xs text-zinc-100 cursor-pointer"
              >
                Muat +120 Write-Up Lagi
              </button>
            </div>
          )}
        </BezelCard>
      )}
    </section>
  );
}

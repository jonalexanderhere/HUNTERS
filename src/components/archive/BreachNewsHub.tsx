import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  ArrowsClockwise,
  Broadcast,
  Globe,
  MagnifyingGlass,
  ShieldWarning,
  WarningOctagon,
} from '@phosphor-icons/react';
import type { BreachNewsBundle, BreachNewsItem } from '../../types/archive';

interface BreachNewsHubProps {
  bundle: BreachNewsBundle | null;
  loading: boolean;
  onNotify: (msg: string) => void;
}

type FeedFilter = 'all' | 'indonesia' | 'global' | 'ransomware' | 'advisory';

const PAGE_SIZE = 30;

const LIVE_RSS2JSON_ENDPOINTS: { source: string; region: 'global' | 'indonesia'; kind: 'breach-news' | 'advisory'; rss: string }[] = [
  {
    source: 'BleepingComputer',
    region: 'global',
    kind: 'breach-news',
    rss: 'https://www.bleepingcomputer.com/feed/',
  },
  {
    source: 'The Hacker News',
    region: 'global',
    kind: 'breach-news',
    rss: 'https://feeds.feedburner.com/TheHackersNews',
  },
  {
    source: 'Cyber News Indonesia',
    region: 'indonesia',
    kind: 'breach-news',
    rss: 'https://news.google.com/rss/search?q=kebocoran+data+OR+serangan+siber+OR+ransomware+Indonesia&hl=id&gl=ID&ceid=ID:id',
  },
];

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function formatDateBadge(iso: string): string {
  if (!iso) return 'Terbaru';
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
    return dt.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function BreachNewsHub({ bundle, loading, onNotify }: BreachNewsHubProps) {
  const [liveItems, setLiveItems] = useState<BreachNewsItem[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const fetchLiveUpdates = useCallback(
    async (silent = false) => {
      setRefreshing(true);
      const collected: BreachNewsItem[] = [];
      try {
        const rssTasks = LIVE_RSS2JSON_ENDPOINTS.map(async (ep) => {
          try {
            const res = await fetch(
              `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(ep.rss)}`
            );
            if (!res.ok) return;
            const json = (await res.json()) as {
              status?: string;
              items?: { title?: string; link?: string; pubDate?: string; description?: string }[];
            };
            if (json.status !== 'ok' || !Array.isArray(json.items)) return;
            for (const item of json.items.slice(0, 15)) {
              if (!item.title || !item.link) continue;
              const iso = item.pubDate
                ? new Date(item.pubDate.replace(' ', 'T') + 'Z').toISOString()
                : new Date().toISOString();
              collected.push({
                id: `live-${item.link}`,
                title: stripHtml(item.title),
                url: item.link,
                source: ep.source,
                region: ep.region,
                kind: ep.kind,
                publishedAt: iso,
                summary: stripHtml(item.description || '').slice(0, 260),
                tags: [ep.region === 'indonesia' ? 'Indonesia' : 'Global', 'Live Feed'],
              });
            }
          } catch {
            // graceful fallback to static snapshot
          }
        });

        await Promise.all(rssTasks);
        if (collected.length > 0) {
          setLiveItems(collected);
          setLastSyncedAt(new Date().toISOString());
          if (!silent) {
            onNotify(`Live feed diperbarui (+${collected.length} berita terbaru)`);
          }
        } else if (!silent) {
          onNotify('Menampilkan snapshot terbaru (live RSS rate-limited / offline)');
        }
      } finally {
        setRefreshing(false);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    fetchLiveUpdates(true);
  }, [fetchLiveUpdates]);

  const mergedItems = useMemo(() => {
    const base = bundle?.items ?? [];
    const seen = new Set<string>();
    const out: BreachNewsItem[] = [];

    for (const it of [...liveItems, ...base]) {
      const key = it.title.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 64);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(it);
    }

    out.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
    return out;
  }, [liveItems, bundle]);

  const counts = useMemo(() => {
    return {
      all: mergedItems.length,
      indonesia: mergedItems.filter((i) => i.region === 'indonesia').length,
      global: mergedItems.filter((i) => i.region === 'global').length,
      ransomware: mergedItems.filter((i) => i.kind === 'ransomware-watch').length,
      advisory: mergedItems.filter((i) => i.kind === 'advisory').length,
    };
  }, [mergedItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mergedItems.filter((it) => {
      if (filter === 'indonesia' && it.region !== 'indonesia') return false;
      if (filter === 'global' && it.region !== 'global') return false;
      if (filter === 'ransomware' && it.kind !== 'ransomware-watch') return false;
      if (filter === 'advisory' && it.kind !== 'advisory') return false;
      if (!q) return true;
      const hay = `${it.title} ${it.source} ${it.summary} ${it.victim ?? ''} ${it.group ?? ''} ${it.country ?? ''} ${it.tags.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [mergedItems, filter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className="pb-20 space-y-6">
      {/* Live Hero Header */}
      <div className="border-b border-white/[0.07] bg-dot-grid hero-horizon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="inline-flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-0.5 text-rose-200">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                LIVE BREACH &amp; INCIDENT MONITOR
              </span>
              <span className="rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-0.5 text-zinc-400">
                Global · Indonesia · Ransomware Intel · CISA
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Berita Kebocoran Data &amp; Insiden Siber (Dunia &amp; Indonesia)
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Pantauan berita insiden kebocoran data, serangan ransomware, dan peringatan keamanan
              siber secara live dari media intelijen global &amp; nasional (BleepingComputer, The
              Hacker News, DataBreaches, Krebs, CISA, RansomWatch &amp; Berita Siber Indonesia).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => fetchLiveUpdates(false)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-60 text-zinc-950 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowsClockwise size={14} className={refreshing ? 'animate-spin' : ''} />
              <span>{refreshing ? 'Menyinkronkan...' : 'Refresh Live Feed'}</span>
            </button>
            <div className="modern-panel rounded-lg px-3 py-2 font-mono-code text-[11px] text-zinc-400">
              Sync:{' '}
              <strong className="text-zinc-200">
                {formatDateBadge(lastSyncedAt || bundle?.updatedAt || '')}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
        {/* Region / Category Tabs + Search */}
        <div className="modern-panel rounded-xl p-4 space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Semua Feed', count: counts.all },
                  { id: 'indonesia', label: 'Indonesia (ID)', count: counts.indonesia },
                  { id: 'global', label: 'Global / Dunia', count: counts.global },
                  { id: 'ransomware', label: 'Ransomware / Leak Watch', count: counts.ransomware },
                  { id: 'advisory', label: 'CISA Advisories', count: counts.advisory },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono-code text-xs transition-all cursor-pointer ${
                    filter === tab.id
                      ? 'border-white/30 bg-white text-zinc-950 font-semibold'
                      : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={filter === tab.id ? 'text-zinc-700' : 'text-zinc-500'}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-80">
              <MagnifyingGlass
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari insiden, kelompok ransomware, instansi..."
                className="w-full rounded-lg border border-white/[0.09] bg-[#09090B] pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/40"
              />
            </div>
          </div>
        </div>

        {/* Feed Grid */}
        {loading && mergedItems.length === 0 ? (
          <div className="modern-panel rounded-xl p-12 text-center font-mono-code text-xs text-zinc-400">
            MEMUAT FEED BERITA BREACH LIVE...
          </div>
        ) : pageItems.length === 0 ? (
          <div className="modern-panel rounded-xl p-12 text-center text-sm text-zinc-400">
            Tidak ada laporan insiden yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pageItems.map((item) => {
                const isId = item.region === 'indonesia';
                const isRw = item.kind === 'ransomware-watch';
                const isAdv = item.kind === 'advisory';
                return (
                  <article
                    key={item.id}
                    className="modern-panel modern-card rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 uppercase ${
                              isId
                                ? 'border-rose-500/35 bg-rose-500/15 text-rose-200'
                                : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                            }`}
                          >
                            <Globe size={10} />
                            {isId ? 'Indonesia' : 'Global'}
                          </span>
                          {isRw && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-amber-200 uppercase">
                              <WarningOctagon size={10} />
                              {item.group || 'Ransomware'}
                            </span>
                          )}
                          {isAdv && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-emerald-300 uppercase">
                              <ShieldWarning size={10} />
                              Advisory
                            </span>
                          )}
                          <span className="text-zinc-400">{item.source}</span>
                        </div>
                        <span className="text-zinc-500">{formatDateBadge(item.publishedAt)}</span>
                      </div>

                      <h2 className="font-display text-base sm:text-lg font-semibold text-zinc-100 leading-snug">
                        {item.title}
                      </h2>

                      {item.summary && (
                        <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed line-clamp-3">
                          {item.summary}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[10px] text-zinc-500">
                        {item.tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="rounded border border-white/[0.07] bg-[#09090B] px-1.5 py-0.5 text-zinc-400"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>

                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] px-2.5 py-1 font-mono-code text-[11px] text-zinc-200 hover:text-white transition-colors shrink-0"
                      >
                        <Broadcast size={11} />
                        <span>Baca Sumber</span>
                        <ArrowSquareOut size={11} />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="modern-panel rounded-xl px-4 py-3 flex items-center justify-between font-mono-code text-xs text-zinc-400">
                <span>
                  Halaman <strong className="text-white">{safePage}</strong> / {totalPages} (
                  {filtered.length} laporan)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 160, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowLeft size={12} />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 160, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                  >
                    <span>Next</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

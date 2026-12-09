import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  ArrowUpRight,
  ArrowsClockwise,
  BookOpenText,
  Broadcast,
  Clock,
  Globe,
  Image as ImageIcon,
  MagnifyingGlass,
  Pause,
  Play,
  ShieldWarning,
  WarningOctagon,
  X,
} from '@phosphor-icons/react';
import type { BreachNewsBundle, BreachNewsImage, BreachNewsItem } from '../../types/archive';
import { BezelCard, EyebrowPill, IslandButton, Reveal } from '../ui/VanguardPrimitives';

interface BreachNewsHubProps {
  bundle: BreachNewsBundle | null;
  loading: boolean;
  onNotify: (msg: string) => void;
}

type FeedFilter = 'all' | 'indonesia' | 'global' | 'ransomware' | 'advisory';

const PAGE_SIZE = 18;
const AUTO_REFRESH_SECONDS = 90;

const LIVE_RSS_ENDPOINTS: {
  source: string;
  region: 'global' | 'indonesia';
  kind: 'breach-news' | 'advisory';
  rss: string;
  cyberFilter?: boolean;
}[] = [
  {
    source: 'The Hacker News',
    region: 'global',
    kind: 'breach-news',
    rss: 'https://feeds.feedburner.com/TheHackersNews',
  },
  {
    source: 'BleepingComputer',
    region: 'global',
    kind: 'breach-news',
    rss: 'https://www.bleepingcomputer.com/feed/',
  },
  {
    source: 'The Record',
    region: 'global',
    kind: 'breach-news',
    rss: 'https://therecord.media/feed',
  },
  {
    source: 'Detik Inet Security',
    region: 'indonesia',
    kind: 'breach-news',
    rss: 'https://inet.detik.com/security/rss',
  },
  {
    source: 'CNN Indonesia Tekno',
    region: 'indonesia',
    kind: 'breach-news',
    rss: 'https://www.cnnindonesia.com/teknologi/rss',
    cyberFilter: true,
  },
];

const ID_CYBER_RE =
  /(siber|cyber|kebocoran|data bocor|retas|peretas|hacker|hack|ransomware|malware|phishing|scam|bssn|csirt|breach|ddos|trojan|spyware|keamanan|kerentanan|zero-day|cve-|bobol|dibobol|enkripsi|dark web|pdns)/i;

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractImageFromHtml(htmlStr: string): string {
  if (!htmlStr) return '';
  const m = htmlStr.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (!m) return '';
  const src = m[1].trim();
  if (!src.startsWith('http')) return '';
  if (/(favicon|pixel|1x1|feedburner|doubleclick|logo|\.svg)/i.test(src)) return '';
  return src;
}

function extractParagraphsFromHtml(htmlStr: string): string[] {
  if (!htmlStr || htmlStr.length < 240) return [];
  const matches = htmlStr.match(/<(?:p|h2|h3|blockquote)[^>]*>[\s\S]*?<\/(?:p|h2|h3|blockquote)>/gi);
  if (!matches) return [];
  const out: string[] = [];
  for (const block of matches) {
    const isHeading = /^<h[23]/i.test(block);
    const isQuote = /^<blockquote/i.test(block);
    const txt = stripHtml(block);
    if (txt.length < 30) continue;
    out.push(isHeading ? `## ${txt}` : isQuote ? `> ${txt}` : txt);
    if (out.length >= 30) break;
  }
  return out;
}

function parseJinaMarkdown(md: string): { paragraphs: string[]; images: BreachNewsImage[] } {
  const paragraphs: string[] = [];
  const images: BreachNewsImage[] = [];
  const seenImg = new Set<string>();

  const markerIdx = md.indexOf('Markdown Content:');
  const body = markerIdx >= 0 ? md.slice(markerIdx + 'Markdown Content:'.length) : md;
  const lines = body.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Extract markdown images ![alt](url)
    const imgMatch = line.match(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/);
    if (imgMatch) {
      const src = imgMatch[2];
      if (!seenImg.has(src) && !/(favicon|pixel|1x1|logo|avatar|\.svg|doubleclick)/i.test(src)) {
        seenImg.add(src);
        images.push({ src, alt: imgMatch[1] || 'Editorial Photo' });
      }
      continue;
    }

    // Skip navigation / boilerplate link lines
    if (line.startsWith('[') && line.endsWith(')') && line.length < 110) continue;
    if (/^(advertisement|share|follow us|subscribe|baca juga|related|copyright|sign in|log in)/i.test(line)) {
      continue;
    }

    if (line.startsWith('## ') || line.startsWith('### ')) {
      const h = line.replace(/^#{2,3}\s+/, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
      if (h.length >= 8 && h.length <= 130) paragraphs.push(`## ${h}`);
      continue;
    }

    const cleaned = line
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length >= 42 && !cleaned.startsWith('http')) {
      paragraphs.push(cleaned);
    }
    if (paragraphs.length >= 34) break;
  }

  return { paragraphs, images: images.slice(0, 6) };
}

function formatDateBadge(iso: string): string {
  if (!iso) return 'Baru saja';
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

function formatRelativeTime(iso: string): string {
  if (!iso) return 'Live';
  const dt = new Date(iso).getTime();
  if (Number.isNaN(dt)) return iso.slice(0, 10);
  const diffMin = Math.floor((Date.now() - dt) / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 14) return `${diffDay} hari lalu`;
  return formatDateBadge(iso);
}

function NewsCoverFrame({
  item,
  heightClass = 'h-48',
  priority = false,
}: {
  item: BreachNewsItem;
  heightClass?: string;
  priority?: boolean;
}) {
  const [imgErr, setImgErr] = useState(false);
  const isRw = item.kind === 'ransomware-watch';
  const isAdv = item.kind === 'advisory';
  const isId = item.region === 'indonesia';
  const cover = item.coverImage || item.images?.[0]?.src || '';

  if (cover && !imgErr) {
    return (
      <div className={`relative w-full ${heightClass} overflow-hidden bg-[#07070A]`}>
        <img
          src={cover}
          alt={item.title}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover object-center opacity-90 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.04] group-hover:opacity-100"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/25 to-transparent" />
        <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono-code text-[10px] uppercase tracking-[0.14em] ${
              isId
                ? 'bg-rose-500/85 text-white'
                : 'bg-[#050505]/80 text-zinc-100 ring-1 ring-white/15'
            }`}
          >
            <Globe size={10} weight="light" />
            {isId ? 'Indonesia' : 'Global'}
          </span>
          {item.isRealtime && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/85 text-[#050505] px-2.5 py-0.5 font-mono-code text-[10px] font-semibold uppercase tracking-[0.14em]">
              LIVE
            </span>
          )}
        </div>
        {(item.images?.length ?? 0) > 1 && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#050505]/80 ring-1 ring-white/15 px-2.5 py-0.5 font-mono-code text-[10px] text-zinc-200">
            <ImageIcon size={11} weight="light" />
            {item.images?.length} foto
          </span>
        )}
      </div>
    );
  }

  // Editorial Obsidian Threat-Intel Graphic Cover (for RansomWatch / CISA Advisories / image fallback)
  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden p-5 flex flex-col justify-between ${
        isRw
          ? 'bg-gradient-to-br from-[#190B10] via-[#0C090C] to-[#08080B]'
          : isAdv
            ? 'bg-gradient-to-br from-[#081713] via-[#0A0C0E] to-[#08080B]'
            : 'bg-gradient-to-br from-[#0B121D] via-[#0A0B0F] to-[#08080B]'
      }`}
    >
      <div className="bg-dot-grid absolute inset-0 opacity-60 pointer-events-none" />
      <div className="relative flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono-code text-[10px] uppercase tracking-[0.14em] ${
            isRw
              ? 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/30'
              : isAdv
                ? 'bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/30'
                : 'bg-sky-500/15 text-sky-200 ring-1 ring-sky-400/30'
          }`}
        >
          {isRw ? (
            <WarningOctagon size={11} weight="light" />
          ) : isAdv ? (
            <ShieldWarning size={11} weight="light" />
          ) : (
            <Broadcast size={11} weight="light" />
          )}
          {isRw ? item.group || 'RansomWatch' : isAdv ? 'CISA Advisory' : item.source}
        </span>
        <span className="font-mono-code text-[10px] uppercase tracking-[0.16em] text-zinc-500">
          {item.country || (isId ? 'ID' : 'GLOBAL')}
        </span>
      </div>

      <div className="relative space-y-1">
        <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
          {isRw ? 'INCIDENT THREAT DOSSIER' : isAdv ? 'OFFICIAL VULNERABILITY BULLETIN' : 'CYBER INTEL BRIEFING'}
        </p>
        <p className="font-display text-lg font-medium text-zinc-200 line-clamp-1">
          {item.victim || item.source}
        </p>
      </div>
    </div>
  );
}

export function BreachNewsHub({ bundle, loading, onNotify }: BreachNewsHubProps) {
  const [liveItems, setLiveItems] = useState<BreachNewsItem[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [autoLive, setAutoLive] = useState(true);
  const [countdown, setCountdown] = useState(AUTO_REFRESH_SECONDS);

  const [filter, setFilter] = useState<FeedFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  // Full In-App Article Reader state + live on-demand full-text cache
  const [activeArticle, setActiveArticle] = useState<BreachNewsItem | null>(null);
  const [hydratedMap, setHydratedMap] = useState<
    Record<string, { content: string[]; images: BreachNewsImage[] }>
  >({});
  const [hydratingId, setHydratingId] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<BreachNewsImage | null>(null);

  const fetchLiveUpdates = useCallback(
    async (silent = false) => {
      setRefreshing(true);
      const collected: BreachNewsItem[] = [];

      try {
        // 1. Live RSS feeds (Global + Indonesia) via CORS-safe rss2json
        const rssTasks = LIVE_RSS_ENDPOINTS.map(async (ep) => {
          try {
            const res = await fetch(
              `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(ep.rss)}`
            );
            if (!res.ok) return;
            const json = (await res.json()) as {
              status?: string;
              items?: {
                title?: string;
                link?: string;
                pubDate?: string;
                author?: string;
                thumbnail?: string;
                enclosure?: { link?: string };
                description?: string;
                content?: string;
              }[];
            };
            if (json.status !== 'ok' || !Array.isArray(json.items)) return;
            for (const item of json.items.slice(0, 15)) {
              if (!item.title || !item.link) continue;
              const title = stripHtml(item.title);
              const desc = stripHtml(item.description || '').slice(0, 320);
              if (ep.cyberFilter && !ID_CYBER_RE.test(`${title} ${desc}`)) continue;

              const rawHtml = item.content || item.description || '';
              const cover =
                (item.enclosure?.link && item.enclosure.link.startsWith('http')
                  ? item.enclosure.link
                  : '') ||
                (item.thumbnail && item.thumbnail.startsWith('http') ? item.thumbnail : '') ||
                extractImageFromHtml(rawHtml);

              const paras = extractParagraphsFromHtml(rawHtml);
              const iso = item.pubDate
                ? new Date(item.pubDate.replace(' ', 'T') + 'Z').toISOString()
                : new Date().toISOString();

              collected.push({
                id: `live-${item.link}`,
                title,
                url: item.link,
                source: ep.source,
                region: ep.region,
                kind: ep.kind,
                publishedAt: iso,
                summary: desc,
                coverImage: cover,
                images: cover ? [{ src: cover, alt: title }] : [],
                author: item.author || ep.source,
                readMinutes: Math.max(2, Math.round(paras.join(' ').split(' ').length / 200)),
                content: paras,
                hasFullContent: paras.length >= 3,
                isRealtime: true,
                tags: [ep.region === 'indonesia' ? 'Indonesia' : 'Global', 'Realtime'],
              });
            }
          } catch {
            // graceful fallback to static snapshot
          }
        });

        // 2. Live RansomWatch JSON directly from GitHub raw (CORS-enabled)
        const rwTask = (async () => {
          try {
            const res = await fetch(
              'https://raw.githubusercontent.com/joshhighet/ransomwatch/main/posts.json'
            );
            if (!res.ok) return;
            const posts = (await res.json()) as {
              post_title?: string;
              group_name?: string;
              discovered?: string;
              country?: string;
              activity?: string;
              description?: string;
            }[];
            if (!Array.isArray(posts)) return;
            const sorted = posts
              .slice()
              .sort((a, b) => String(b.discovered || '').localeCompare(String(a.discovered || '')))
              .slice(0, 20);
            for (const p of sorted) {
              const victim = (p.post_title || '').trim();
              const group = (p.group_name || 'Ransomware Group').trim();
              if (!victim) continue;
              const disc = String(p.discovered || '').slice(0, 19).replace(' ', 'T');
              const iso = disc ? (disc.endsWith('Z') ? disc : `${disc}Z`) : new Date().toISOString();
              const country = (p.country || 'GLOBAL').toUpperCase();
              const region = country === 'ID' ? 'indonesia' : 'global';
              const summary =
                stripHtml(p.description || '').slice(0, 260) ||
                `Klaim insiden kebocoran/ransomware pada ${victim} oleh kelompok ${group}.`;
              collected.push({
                id: `live-rw-${victim}-${group}`,
                title: `${victim} — Claimed by ${group}`,
                victim,
                group,
                country,
                sector: p.activity || 'General',
                url: 'https://www.ransomware.live/',
                source: 'RansomWatch Live',
                region,
                kind: 'ransomware-watch',
                publishedAt: iso,
                summary,
                content: [
                  '## Ringkasan Insiden Live',
                  summary,
                  '## Profil Ancaman & Entitas',
                  `Entitas Terdampak: ${victim} · Threat Actor: ${group} · Negara: ${country} · Sektor: ${p.activity || 'Umum'}.`,
                  '## Rekomendasi Respon Cepat',
                  `Audit eksposur kredensial VPN/RDP, verifikasi IOC kelompok ${group}, dan pastikan backup offline bebas enkripsi.`,
                ],
                hasFullContent: true,
                isRealtime: true,
                readMinutes: 2,
                tags: [group, country, 'Live Watch'],
              });
            }
          } catch {
            // graceful fallback
          }
        })();

        await Promise.all([...rssTasks, rwTask]);

        if (collected.length > 0) {
          setLiveItems(collected);
          setLastSyncedAt(new Date().toISOString());
          setCountdown(AUTO_REFRESH_SECONDS);
          if (!silent) {
            onNotify(`Realtime feed tersinkron (+${collected.length} update live)`);
          }
        } else if (!silent) {
          onNotify('Menampilkan arsip terbaru (live RSS sedang rate-limit)');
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

  // Auto-live realtime countdown & polling
  useEffect(() => {
    if (!autoLive) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchLiveUpdates(true);
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [autoLive, fetchLiveUpdates]);

  // Merge live + rich full-text snapshot (preferring snapshot full content + coverImage when same story!)
  const mergedItems = useMemo(() => {
    const base = bundle?.items ?? [];
    const byKey = new Map<string, BreachNewsItem>();

    const normKey = (title: string) =>
      title.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 56);

    // Seed with rich full-text + image snapshot first
    for (const it of base) {
      const k = normKey(it.title);
      if (k && !byKey.has(k)) byKey.set(k, it);
    }

    // Overlay realtime items: keep snapshot's full text & HD cover if same story, or insert brand-new live story!
    for (const live of liveItems) {
      const k = normKey(live.title);
      if (!k) continue;
      const existing = byKey.get(k);
      if (existing) {
        byKey.set(k, {
          ...existing,
          isRealtime: true,
          coverImage: existing.coverImage || live.coverImage,
          publishedAt:
            (live.publishedAt || '') > (existing.publishedAt || '')
              ? live.publishedAt
              : existing.publishedAt,
        });
      } else {
        byKey.set(k, live);
      }
    }

    const out = Array.from(byKey.values());
    out.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
    return out;
  }, [liveItems, bundle]);

  const counts = useMemo(
    () => ({
      all: mergedItems.length,
      indonesia: mergedItems.filter((i) => i.region === 'indonesia').length,
      global: mergedItems.filter((i) => i.region === 'global').length,
      ransomware: mergedItems.filter((i) => i.kind === 'ransomware-watch').length,
      advisory: mergedItems.filter((i) => i.kind === 'advisory').length,
      withImages: mergedItems.filter((i) => Boolean(i.coverImage)).length,
    }),
    [mergedItems]
  );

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

  // Open an article directly inside the web app & hydrate live full-text if it came from a thin live RSS ping
  const openArticleInApp = useCallback(
    async (item: BreachNewsItem) => {
      setActiveArticle(item);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const alreadyFull =
        (item.content && item.content.length >= 3) || Boolean(hydratedMap[item.id]);
      if (alreadyFull || !item.url || item.kind === 'ransomware-watch') return;

      setHydratingId(item.id);
      try {
        const res = await fetch(`https://r.jina.ai/${item.url}`, {
          headers: { Accept: 'text/plain' },
        });
        if (!res.ok) return;
        const md = await res.text();
        const parsed = parseJinaMarkdown(md);
        if (parsed.paragraphs.length >= 2) {
          setHydratedMap((prev) => ({
            ...prev,
            [item.id]: {
              content: parsed.paragraphs,
              images:
                parsed.images.length > 0
                  ? parsed.images
                  : item.images ?? (item.coverImage ? [{ src: item.coverImage, alt: item.title }] : []),
            },
          }));
        }
      } catch {
        // Keep graceful summary fallback
      } finally {
        setHydratingId((prev) => (prev === item.id ? null : prev));
      }
    },
    [hydratedMap]
  );

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightboxImg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImg(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImg]);

  /* =========================================================================
     FULL IN-APP MAGAZINE EDITORIAL READER VIEW
     ========================================================================= */
  if (activeArticle) {
    const hydrated = hydratedMap[activeArticle.id];
    const paragraphs =
      hydrated?.content && hydrated.content.length > (activeArticle.content?.length ?? 0)
        ? hydrated.content
        : activeArticle.content ?? [];
    const galleryImages: BreachNewsImage[] =
      hydrated?.images && hydrated.images.length > (activeArticle.images?.length ?? 0)
        ? hydrated.images
        : activeArticle.images && activeArticle.images.length > 0
          ? activeArticle.images
          : activeArticle.coverImage
            ? [{ src: activeArticle.coverImage, alt: activeArticle.title }]
            : [];
    const heroPhoto = galleryImages[0]?.src || activeArticle.coverImage || '';
    const extraPhotos = galleryImages.slice(1);
    const isHydrating = hydratingId === activeArticle.id;

    const relatedStories = mergedItems
      .filter((x) => x.id !== activeArticle.id && x.region === activeArticle.region)
      .slice(0, 3);

    return (
      <section className="min-h-[100dvh] pb-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 sm:pt-12 space-y-10">
          {/* Top Reader Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <IslandButton
              variant="secondary"
              onClick={() => {
                setActiveArticle(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              icon={<ArrowLeft size={14} weight="light" />}
            >
              Kembali ke Live Breach Feed
            </IslandButton>

            <div className="flex items-center gap-2 font-mono-code text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] ring-1 ring-white/[0.09] px-3 py-1.5">
                <Clock size={12} weight="light" className="text-emerald-400" />
                <span>{activeArticle.readMinutes ?? 3} mnt baca</span>
              </span>
              <a
                href={activeArticle.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] ring-1 ring-white/[0.09] px-3.5 py-1.5 text-zinc-200 transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
              >
                <span>Sumber Asli</span>
                <ArrowSquareOut size={12} weight="light" />
              </a>
            </div>
          </div>

          {/* Editorial Headline & Metadata */}
          <Reveal>
            <header className="space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <EyebrowPill tone={activeArticle.region === 'indonesia' ? 'rose' : 'sky'} pulse>
                  {activeArticle.region === 'indonesia' ? 'Indonesia Cyber Desk' : 'Global Cyber Intel'}
                </EyebrowPill>
                <EyebrowPill tone="neutral">{activeArticle.source}</EyebrowPill>
                {activeArticle.group && (
                  <EyebrowPill tone="amber">{activeArticle.group}</EyebrowPill>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-white leading-[1.08]">
                {activeArticle.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 font-mono-code text-xs text-zinc-400">
                <span>
                  Oleh <strong className="text-zinc-200 font-medium">{activeArticle.author || activeArticle.source}</strong>
                </span>
                <span className="text-zinc-700">·</span>
                <span>{formatDateBadge(activeArticle.publishedAt)}</span>
                {activeArticle.sector && (
                  <>
                    <span className="text-zinc-700">·</span>
                    <span>Sektor: {activeArticle.sector}</span>
                  </>
                )}
              </div>
            </header>
          </Reveal>

          {/* Double-Bezel High-Resolution Hero Photo */}
          {heroPhoto && (
            <Reveal delayMs={60}>
              <BezelCard size="lg">
                <figure className="overflow-hidden rounded-[calc(2rem-0.375rem)] bg-[#07070A]">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImg({ src: heroPhoto, alt: activeArticle.title })
                    }
                    className="group relative block w-full overflow-hidden cursor-zoom-in"
                  >
                    <img
                      src={heroPhoto}
                      alt={activeArticle.title}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[520px] object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.02]"
                    />
                    <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-[#050505]/80 ring-1 ring-white/15 px-3 py-1 font-mono-code text-[10px] text-zinc-200">
                      <ImageIcon size={12} weight="light" />
                      Perbesar Foto
                    </span>
                  </button>
                  <figcaption className="px-6 py-3.5 border-t border-white/[0.06] font-mono-code text-[11px] text-zinc-400 flex items-center justify-between gap-4">
                    <span className="truncate">{activeArticle.title}</span>
                    <span className="shrink-0 text-zinc-500">{activeArticle.source}</span>
                  </figcaption>
                </figure>
              </BezelCard>
            </Reveal>
          )}

          {/* Full In-App Article Body */}
          <Reveal delayMs={100}>
            <BezelCard size="lg" innerClassName="p-6 sm:p-10 lg:p-14">
              <article className="mx-auto max-w-[68ch] space-y-6">
                {activeArticle.summary && (
                  <p className="text-base sm:text-lg text-zinc-200 font-medium leading-[1.75] border-l-2 border-emerald-400/60 pl-5">
                    {activeArticle.summary}
                  </p>
                )}

                {isHydrating && (
                  <div className="flex items-center gap-3 rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08] px-5 py-4 font-mono-code text-xs text-emerald-300">
                    <ArrowsClockwise size={15} weight="light" className="animate-spin" />
                    <span>Mengambil isi berita lengkap secara realtime langsung ke pembaca...</span>
                  </div>
                )}

                {paragraphs.length > 0 ? (
                  <div className="space-y-5 pt-2">
                    {paragraphs.map((block, idx) => {
                      if (block.startsWith('## ')) {
                        return (
                          <h2
                            key={idx}
                            className="font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-white pt-5"
                          >
                            {block.slice(3)}
                          </h2>
                        );
                      }
                      if (block.startsWith('> ')) {
                        return (
                          <blockquote
                            key={idx}
                            className="rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08] px-5 py-4 text-sm sm:text-[15px] italic text-zinc-300 leading-[1.8]"
                          >
                            {block.slice(2)}
                          </blockquote>
                        );
                      }
                      if (block.startsWith('```')) {
                        const code = block.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
                        return (
                          <pre
                            key={idx}
                            className="rounded-2xl bg-[#050507] ring-1 ring-white/[0.08] p-4 overflow-x-auto font-mono-code text-xs text-emerald-300 leading-relaxed"
                          >
                            <code>{code}</code>
                          </pre>
                        );
                      }
                      return (
                        <p
                          key={idx}
                          className="text-[15px] sm:text-base text-zinc-300 leading-[1.85]"
                        >
                          {block}
                        </p>
                      );
                    })}
                  </div>
                ) : (
                  !isHydrating && (
                    <div className="rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08] p-6 space-y-3">
                      <p className="text-sm text-zinc-300 leading-relaxed">
                        Publisher ini membatasi ekstraksi teks penuh dari sisi klien. Ringkasan utama
                        ditampilkan di atas, dan Anda dapat membuka halaman asli secara langsung.
                      </p>
                      <IslandButton href={activeArticle.url} variant="secondary">
                        Buka Artikel di {activeArticle.source}
                      </IslandButton>
                    </div>
                  )
                )}

                {/* Inline Additional Photos from the Article */}
                {extraPhotos.length > 0 && (
                  <div className="pt-8 space-y-4">
                    <EyebrowPill tone="neutral">Dokumentasi &amp; Gambar Artikel ({extraPhotos.length})</EyebrowPill>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {extraPhotos.map((img, i) => (
                        <button
                          key={img.src + i}
                          type="button"
                          onClick={() => setLightboxImg(img)}
                          className="group bezel-shell-md text-left cursor-zoom-in"
                        >
                          <div className="bezel-core-md overflow-hidden">
                            <img
                              src={img.src}
                              alt={img.alt || activeArticle.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-full h-44 object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.03]"
                            />
                            {img.alt && (
                              <p className="px-3.5 py-2 font-mono-code text-[10px] text-zinc-400 truncate">
                                {img.alt}
                              </p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tags Footer */}
                <div className="pt-8 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeArticle.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/[0.04] ring-1 ring-white/[0.09] px-3 py-1 font-mono-code text-[10px] text-zinc-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <IslandButton href={activeArticle.url} variant="secondary">
                    Kunjungi Sumber Asli
                  </IslandButton>
                </div>
              </article>
            </BezelCard>
          </Reveal>

          {/* Related Stories (Keep reading directly inside HUNTERS) */}
          {relatedStories.length > 0 && (
            <div className="space-y-6 pt-4">
              <div className="flex items-center justify-between">
                <EyebrowPill tone="emerald">Berita Terkait — Baca Langsung di Web</EyebrowPill>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedStories.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => openArticleInApp(rel)}
                    className="group bezel-shell-md text-left cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1"
                  >
                    <div className="bezel-core-md h-full overflow-hidden flex flex-col justify-between">
                      <div>
                        <NewsCoverFrame item={rel} heightClass="h-36" />
                        <div className="p-4 space-y-2">
                          <span className="font-mono-code text-[10px] text-zinc-500">
                            {rel.source} · {formatRelativeTime(rel.publishedAt)}
                          </span>
                          <h3 className="font-display text-sm font-medium text-zinc-100 group-hover:text-white line-clamp-2 leading-snug">
                            {rel.title}
                          </h3>
                        </div>
                      </div>
                      <div className="px-4 pb-4 font-mono-code text-[11px] text-emerald-300 inline-flex items-center gap-1">
                        <span>Baca Penuh</span>
                        <ArrowUpRight size={12} weight="light" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* High-End Image Lightbox */}
        {lightboxImg && (
          <div
            onClick={() => setLightboxImg(null)}
            className="fixed inset-0 z-50 bg-[#050505]/92 backdrop-blur-2xl flex items-center justify-center p-4 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              className="fixed top-6 right-6 w-11 h-11 rounded-full bg-white/[0.08] hover:bg-white/[0.15] ring-1 ring-white/15 flex items-center justify-center text-white cursor-pointer"
              aria-label="Tutup lightbox"
            >
              <X size={18} weight="light" />
            </button>
            <figure
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl max-h-[88dvh] flex flex-col items-center gap-3"
            >
              <img
                src={lightboxImg.src}
                alt={lightboxImg.alt || 'Preview'}
                referrerPolicy="no-referrer"
                className="max-h-[78dvh] w-auto rounded-2xl ring-1 ring-white/15 object-contain"
              />
              {lightboxImg.alt && (
                <figcaption className="font-mono-code text-xs text-zinc-300 text-center max-w-2xl">
                  {lightboxImg.alt}
                </figcaption>
              )}
            </figure>
          </div>
        )}
      </section>
    );
  }

  /* =========================================================================
     ASYMMETRICAL BENTO LIVE NEWS DESK VIEW
     ========================================================================= */
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Pick visual lead story + 2 spotlight cards for asymmetrical top bento on page 1
  const showHeroBento = safePage === 1 && !query.trim() && pageItems.length >= 3;
  const visualPool = showHeroBento
    ? [
        ...pageItems.filter((x) => Boolean(x.coverImage)),
        ...pageItems.filter((x) => !x.coverImage),
      ]
    : [];
  const leadStory = showHeroBento ? visualPool[0] : null;
  const sideStories = showHeroBento ? visualPool.slice(1, 3) : [];
  const heroIds = new Set([leadStory?.id, ...sideStories.map((s) => s.id)].filter(Boolean));
  const gridItems = showHeroBento ? pageItems.filter((x) => !heroIds.has(x.id)) : pageItems;

  return (
    <section className="min-h-[100dvh] pb-28">
      {/* Editorial Hero Header with Macro-Whitespace */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-12 sm:pt-16 pb-12 lg:pb-16">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <EyebrowPill tone="rose" pulse>
                  Realtime Breach &amp; Cyber Newsroom
                </EyebrowPill>
                <EyebrowPill tone="emerald">
                  {counts.withImages} Foto Editorial · Baca Full In-App
                </EyebrowPill>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-[-0.03em] text-white leading-[1.03]">
                Berita Kebocoran Data &amp;{' '}
                <span className="text-zinc-400">Insiden Siber Realtime.</span>
              </h1>

              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-2xl">
                Pantau dan baca berita lengkap beserta foto editorial dari Indonesia &amp; Global
                (Detik Security, CNN Indonesia, CNBC Indonesia, The Hacker News, BleepingComputer,
                Dark Reading, CISA &amp; RansomWatch) langsung di dalam web tanpa berpindah tab.
              </p>
            </div>

            {/* Live Realtime Control Capsule (Double-Bezel) */}
            <BezelCard size="md" className="shrink-0 w-full lg:w-auto">
              <div className="p-3.5 sm:p-4 flex flex-wrap items-center gap-3">
                <IslandButton
                  variant="primary"
                  disabled={refreshing}
                  onClick={() => fetchLiveUpdates(false)}
                  icon={
                    <ArrowsClockwise
                      size={14}
                      weight="light"
                      className={refreshing ? 'animate-spin' : ''}
                    />
                  }
                >
                  {refreshing ? 'Menyinkronkan...' : 'Sync Realtime'}
                </IslandButton>

                <button
                  type="button"
                  onClick={() => setAutoLive((v) => !v)}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 font-mono-code text-[11px] ring-1 cursor-pointer transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    autoLive
                      ? 'bg-emerald-500/12 text-emerald-300 ring-emerald-400/30'
                      : 'bg-white/[0.04] text-zinc-400 ring-white/[0.09]'
                  }`}
                >
                  {autoLive ? <Pause size={12} weight="light" /> : <Play size={12} weight="light" />}
                  <span>{autoLive ? `AUTO ${countdown}d` : 'AUTO PAUSED'}</span>
                </button>

                <div className="px-2 font-mono-code text-[10px] text-zinc-500">
                  Update:{' '}
                  <strong className="text-zinc-300">
                    {formatRelativeTime(lastSyncedAt || bundle?.updatedAt || '')}
                  </strong>
                </div>
              </div>
            </BezelCard>
          </div>
        </Reveal>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        {/* Double-Bezel Filter & Search Command Bar */}
        <Reveal delayMs={60}>
          <BezelCard size="md" innerClassName="p-3 sm:p-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Semua', count: counts.all },
                    { id: 'indonesia', label: 'Indonesia (ID)', count: counts.indonesia },
                    { id: 'global', label: 'Global / Dunia', count: counts.global },
                    { id: 'ransomware', label: 'RansomWatch', count: counts.ransomware },
                    { id: 'advisory', label: 'CISA Advisory', count: counts.advisory },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setFilter(tab.id);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono-code text-[11px] cursor-pointer active:scale-[0.98] transition-[transform,background-color,color] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                      filter === tab.id
                        ? 'bg-[#F4F4F5] text-[#050505] font-semibold'
                        : 'bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.07] ring-1 ring-white/[0.07]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={filter === tab.id ? 'text-zinc-600' : 'text-zinc-500'}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-80">
                <MagnifyingGlass
                  size={15}
                  weight="light"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari insiden, ransomware, CVE, instansi..."
                  className="w-full rounded-full bg-[#050507] ring-1 ring-white/[0.09] focus:ring-emerald-400/40 pl-10 pr-4 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none transition-shadow duration-500"
                />
              </div>
            </div>
          </BezelCard>
        </Reveal>

        {loading && mergedItems.length === 0 ? (
          <BezelCard innerClassName="p-16 text-center font-mono-code text-xs text-zinc-400">
            MENYINKRONKAN FEED BERITA SIBER REALTIME...
          </BezelCard>
        ) : pageItems.length === 0 ? (
          <BezelCard innerClassName="p-16 text-center text-sm text-zinc-400">
            Tidak ada berita insiden yang cocok dengan kata kunci pencarian Anda.
          </BezelCard>
        ) : (
          <div className="space-y-10">
            {/* Asymmetrical Bento Lead Showcase (8-col Hero + 4-col Stacked Spotlights) */}
            {showHeroBento && leadStory && (
              <Reveal delayMs={80}>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7">
                  {/* Lead Visual Story — col-span-8 */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openArticleInApp(leadStory)}
                    onKeyDown={(e) => e.key === 'Enter' && openArticleInApp(leadStory)}
                    className="group lg:col-span-8 bezel-shell cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1"
                  >
                    <div className="bezel-core h-full overflow-hidden flex flex-col justify-between">
                      <div>
                        <NewsCoverFrame
                          item={leadStory}
                          heightClass="h-64 sm:h-80 lg:h-[360px]"
                          priority
                        />
                        <div className="p-6 sm:p-8 space-y-4">
                          <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px] text-zinc-400">
                            <span className="text-emerald-300 font-medium">{leadStory.source}</span>
                            <span className="text-zinc-700">·</span>
                            <span>{formatRelativeTime(leadStory.publishedAt)}</span>
                            <span className="text-zinc-700">·</span>
                            <span>{leadStory.readMinutes ?? 3} mnt baca full</span>
                          </div>
                          <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-white leading-[1.14]">
                            {leadStory.title}
                          </h2>
                          {leadStory.summary && (
                            <p className="text-sm text-zinc-400 leading-relaxed line-clamp-3">
                              {leadStory.summary}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="px-6 sm:px-8 pb-6 sm:pb-8 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap gap-1.5">
                          {leadStory.tags.slice(0, 3).map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] px-3 py-1 font-mono-code text-[10px] text-zinc-300"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                        <span className="inline-flex items-center gap-2.5 rounded-full bg-[#F4F4F5] text-[#050505] pl-4 pr-1.5 py-1.5 text-xs font-medium">
                          <span>Baca Full In-App</span>
                          <span className="w-7 h-7 rounded-full bg-[#050505]/10 flex items-center justify-center transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                            <ArrowUpRight size={13} weight="light" />
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stacked Secondary Spotlights — col-span-4 */}
                  <div className="lg:col-span-4 flex flex-col gap-6">
                    {sideStories.map((story) => (
                      <button
                        key={story.id}
                        type="button"
                        onClick={() => openArticleInApp(story)}
                        className="group flex-1 bezel-shell-md text-left cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1"
                      >
                        <div className="bezel-core-md h-full overflow-hidden flex flex-col justify-between">
                          <div>
                            <NewsCoverFrame item={story} heightClass="h-40" />
                            <div className="p-5 space-y-2">
                              <div className="flex items-center justify-between gap-2 font-mono-code text-[10px] text-zinc-500">
                                <span className="text-zinc-300 truncate">{story.source}</span>
                                <span className="shrink-0">{formatRelativeTime(story.publishedAt)}</span>
                              </div>
                              <h3 className="font-display text-base sm:text-lg font-medium tracking-[-0.015em] text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
                                {story.title}
                              </h3>
                            </div>
                          </div>
                          <div className="px-5 pb-4 flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
                            <span className="inline-flex items-center gap-1.5 text-emerald-300">
                              <BookOpenText size={13} weight="light" />
                              <span>Baca Full</span>
                            </span>
                            <ArrowUpRight
                              size={13}
                              weight="light"
                              className="transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}

            {/* Editorial News Cards Grid (Double-Bezel with Photos & Direct In-App Reading) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
              {gridItems.map((item, idx) => (
                <Reveal key={item.id} delayMs={Math.min(idx * 35, 210)}>
                  <article
                    role="button"
                    tabIndex={0}
                    onClick={() => openArticleInApp(item)}
                    onKeyDown={(e) => e.key === 'Enter' && openArticleInApp(item)}
                    className="group h-full bezel-shell-md cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 active:scale-[0.99]"
                  >
                    <div className="bezel-core-md h-full overflow-hidden flex flex-col justify-between">
                      <div>
                        <NewsCoverFrame item={item} heightClass="h-44" />

                        <div className="p-5 sm:p-6 space-y-3">
                          <div className="flex items-center justify-between gap-2 font-mono-code text-[10px] text-zinc-500">
                            <span className="text-zinc-300 truncate">{item.source}</span>
                            <span className="shrink-0">{formatRelativeTime(item.publishedAt)}</span>
                          </div>

                          <h3 className="font-display text-lg font-medium tracking-[-0.015em] text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
                            {item.title}
                          </h3>

                          {item.summary && (
                            <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed line-clamp-3">
                              {item.summary}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-white/[0.05] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-mono-code text-[10px] text-zinc-500 truncate">
                          {item.hasFullContent ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              <BookOpenText size={12} weight="light" />
                              Full Article
                            </span>
                          ) : (
                            <span>Live Reader</span>
                          )}
                          <span>·</span>
                          <span>{item.readMinutes ?? 2}m</span>
                        </div>

                        <span className="w-8 h-8 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1] flex items-center justify-center text-zinc-200 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#F4F4F5] group-hover:text-[#050505]">
                          <ArrowUpRight size={14} weight="light" />
                        </span>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            {/* Pagination Bar */}
            {totalPages > 1 && (
              <BezelCard size="md" innerClassName="px-5 py-3.5 flex items-center justify-between font-mono-code text-xs text-zinc-400">
                <span>
                  Halaman <strong className="text-white">{safePage}</strong> / {totalPages} ·{' '}
                  {filtered.length} berita terindeks
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 140, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] ring-1 ring-white/[0.09] disabled:opacity-35 px-3.5 py-1.5 text-zinc-200 cursor-pointer disabled:cursor-default transition-colors duration-500"
                  >
                    <ArrowLeft size={12} weight="light" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 140, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] ring-1 ring-white/[0.09] disabled:opacity-35 px-3.5 py-1.5 text-zinc-200 cursor-pointer disabled:cursor-default transition-colors duration-500"
                  >
                    <span>Next</span>
                    <ArrowRight size={12} weight="light" />
                  </button>
                </div>
              </BezelCard>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

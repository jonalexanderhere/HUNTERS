import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  ArrowUpRight,
  ArrowsClockwise,
  Clock,
  Globe,
  Image as ImageIcon,
  MagnifyingGlass,
  Pause,
  Play,
  X,
} from '@phosphor-icons/react';
import type { BreachNewsBundle, BreachNewsImage, BreachNewsItem } from '../../types/archive';
import { ReaderTopBar, ReadingProgressBar } from './ReaderToolbar';

interface BreachNewsHubProps {
  bundle: BreachNewsBundle | null;
  loading: boolean;
  onNotify: (msg: string) => void;
}

type FeedFilter = 'all' | 'indonesia' | 'global' | 'ransomware' | 'advisory';

const PAGE_SIZE = 18;
const AUTO_REFRESH_SECONDS = 60;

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
    source: 'SecurityWeek',
    region: 'global',
    kind: 'breach-news',
    rss: 'https://www.securityweek.com/feed/',
  },
  {
    source: 'Dark Reading',
    region: 'global',
    kind: 'breach-news',
    rss: 'https://www.darkreading.com/rss.xml',
  },
  {
    source: 'Detik Inet Security',
    region: 'indonesia',
    kind: 'breach-news',
    rss: 'https://inet.detik.com/security/rss',
    cyberFilter: true,
  },
  {
    source: 'CNN Indonesia Tekno',
    region: 'indonesia',
    kind: 'breach-news',
    rss: 'https://www.cnnindonesia.com/teknologi/rss',
    cyberFilter: true,
  },
  {
    source: 'CNBC Indonesia Tech',
    region: 'indonesia',
    kind: 'breach-news',
    rss: 'https://www.cnbcindonesia.com/tech/rss',
    cyberFilter: true,
  },
];

const ID_CYBER_RE =
  /(serangan siber|keamanan siber|kebocoran data|data bocor|diretas|peretas|peretasan|hacker|ransomware|malware|phishing|scam|bssn|csirt|data breach|ddos|trojan|spyware|celah keamanan|kerentanan|zero-day|cve-|bobol|dibobol|enkripsi|dark web|pdns|botnet|pegasus|sim swap|penyadapan|pencurian data|infostealer)/i;

const EXCLUDE_IRRELEVANT_RE =
  /(cyberbullying|meme tanpa izin|kulkas|buzzer|kanal youtube|jebakan cinta|ceo nvidia|koper sadap|sim dicabut|galaxy s2|iphone 1|emerges from stealth|series [a-d] funding|raises \$\d+|webinar|podcast|whitepaper|black hat usa|sponsored|partner content)/i;

function sanitizeLiveText(raw: string): string {
  return (raw || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#8217;|&#x2019;/gi, '’')
    .replace(/&#8216;|&#x2018;/gi, '‘')
    .replace(/&#8220;|&#8221;|&quot;/gi, '"')
    .replace(/&#8211;|&#8212;|&mdash;|&ndash;/gi, '—')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#39;|&apos;/gi, "'")
    // Strip LaTeX / MathJax / CSS / JS artifacts cleanly
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\\\[[\s\S]*?\\\]/g, ' ')
    .replace(/\\\([\s\S]*?\\\)/g, ' ')
    .replace(/\\(?:frac|text|mathbf|mathrm|mathit|texttt|mathcal|mathbb|sqrt|sum|prod|int)\{[^}]*\}(?:\{[^}]*\})?/g, ' ')
    .replace(/\\[a-zA-Z]{2,}\b/g, ' ')
    .replace(/@media\s*\([^)]*\)\s*\{[^}]*\}/g, ' ')
    .replace(/\b(?:window\.|document\.|googletag\.)[^;]{0,160};?/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s*\[\.\.\.\]\s*$/g, '…')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHtml(html: string): string {
  return sanitizeLiveText(html);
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

    // Skip navigation / boilerplate / sidebar link lines
    if (line.startsWith('[') && line.endsWith(')') && line.length < 110) continue;
    if (/^(berita terkait|baca juga|related articles?|related stories|more from|black hat|upcoming events|about the author)/i.test(line)) {
      break;
    }
    if (/^(advertisement|share|follow us|subscribe|related|copyright|sign in|log in|cookie)/i.test(line)) {
      continue;
    }

    if (line.startsWith('## ') || line.startsWith('### ')) {
      const h = sanitizeLiveText(line.replace(/^#{2,3}\s+/, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'));
      if (h.length >= 8 && h.length <= 125) paragraphs.push(`## ${h}`);
      continue;
    }

    const cleaned = sanitizeLiveText(
      line
        .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
    );

    if (cleaned.length >= 40 && !cleaned.startsWith('http')) {
      paragraphs.push(cleaned);
    }
    if (paragraphs.length >= 34) break;
  }

  while (paragraphs.length > 0 && paragraphs[paragraphs.length - 1].startsWith('## ')) {
    paragraphs.pop();
  }

  return { paragraphs, images: images.slice(0, 5) };
}

function parseLiveHtmlDocument(htmlStr: string, articleUrl: string): { paragraphs: string[]; images: BreachNewsImage[] } {
  if (!htmlStr || typeof DOMParser === 'undefined') return { paragraphs: [], images: [] };
  const doc = new DOMParser().parseFromString(htmlStr, 'text/html');
  const images: BreachNewsImage[] = [];
  const seenImg = new Set<string>();

  const ogImg = doc.querySelector('meta[property="og:image"], meta[name="twitter:image"]')?.getAttribute('content') || '';
  if (ogImg.startsWith('http') && !/(favicon|pixel|1x1|logo|\.svg)/i.test(ogImg)) {
    seenImg.add(ogImg);
    images.push({ src: ogImg, alt: doc.title || 'Editorial Photo' });
  }

  const container =
    doc.querySelector('.detail__body-text, .detail-text, .articlebody, .articleBody, .zox-post-body, .entry-content, .post-content, article, main') ||
    doc.body;

  const paragraphs: string[] = [];
  if (container) {
    container
      .querySelectorAll('script, style, nav, footer, aside, form, .related, .baca-juga, .lihatjg, .ads, .advertisement')
      .forEach((n) => n.remove());

    for (const img of Array.from(container.querySelectorAll('img')).slice(0, 6)) {
      const rawSrc = img.getAttribute('data-src') || img.getAttribute('src') || '';
      try {
        const abs = new URL(rawSrc, articleUrl).href;
        if (abs.startsWith('http') && !seenImg.has(abs) && !/(favicon|pixel|1x1|logo|avatar|\.svg)/i.test(abs)) {
          seenImg.add(abs);
          images.push({ src: abs, alt: img.getAttribute('alt') || 'Foto Artikel' });
        }
      } catch {
        // ignore invalid relative urls
      }
    }

    for (const el of Array.from(container.querySelectorAll('h2, h3, p, blockquote'))) {
      if ((el.tagName === 'H2' || el.tagName === 'H3') && el.querySelector('a')) continue;
      const txt = sanitizeLiveText(el.textContent || '');
      if (/^(berita terkait|baca juga|related articles?|black hat|upcoming events)/i.test(txt)) break;
      if (txt.length < 32) continue;
      if (el.tagName === 'H2' || el.tagName === 'H3') paragraphs.push(`## ${txt}`);
      else if (el.tagName === 'BLOCKQUOTE') paragraphs.push(`> ${txt}`);
      else paragraphs.push(txt);
      if (paragraphs.length >= 34) break;
    }
  }

  return { paragraphs, images: images.slice(0, 5) };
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

function cleanNewsSummary(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/^[A-Z][a-z]+ [A-Z][a-z]+ reports:\s*/i, '')
    .replace(/\s*\[\.\.\.\]\s*$/g, '…')
    .replace(/\s*\[…\]\s*$/g, '…')
    .replace(/\s+/g, ' ')
    .trim();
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
  const isId = item.region === 'indonesia';
  const cover = item.coverImage || item.images?.[0]?.src || '';

  if (!cover || imgErr) return null;

  return (
    <div className={`relative w-full ${heightClass} overflow-hidden bg-[#09090B] border-b border-white/[0.06]`}>
      <img
        src={cover}
        alt={item.title}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className="w-full h-full object-cover object-center opacity-90 group-hover:opacity-100 transition-opacity duration-300"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101014]/70 via-transparent to-transparent" />
      <div className="absolute top-3 left-3 flex items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono-code text-[10px] uppercase ${
            isId
              ? 'bg-rose-500/90 text-white'
              : 'bg-[#09090B]/85 text-zinc-100 border border-white/15'
          }`}
        >
          <Globe size={10} weight="light" />
          {isId ? 'Indonesia' : 'Global'}
        </span>
        {item.isRealtime && (
          <span className="rounded-md bg-emerald-400 text-[#09090B] px-1.5 py-0.5 font-mono-code text-[10px] font-semibold uppercase">
            LIVE
          </span>
        )}
      </div>
      {(item.images?.length ?? 0) > 1 && (
        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-[#09090B]/85 border border-white/15 px-2 py-0.5 font-mono-code text-[10px] text-zinc-200">
          <ImageIcon size={11} weight="light" />
          {item.images?.length} foto
        </span>
      )}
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
              if (EXCLUDE_IRRELEVANT_RE.test(`${title} ${desc}`)) continue;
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
        let parsed: { paragraphs: string[]; images: BreachNewsImage[] } = {
          paragraphs: [],
          images: [],
        };

        // Strategy 1: r.jina.ai CORS reader
        try {
          const res = await fetch(`https://r.jina.ai/${item.url}`, {
            headers: { Accept: 'text/plain' },
          });
          if (res.ok) {
            const md = await res.text();
            parsed = parseJinaMarkdown(md);
          }
        } catch {
          // fall through to Strategy 2
        }

        // Strategy 2: allorigins raw HTML fallback + browser DOMParser
        if (parsed.paragraphs.length < 3) {
          try {
            const res2 = await fetch(
              `https://api.allorigins.win/raw?url=${encodeURIComponent(item.url)}`
            );
            if (res2.ok) {
              const rawHtml = await res2.text();
              const parsed2 = parseLiveHtmlDocument(rawHtml, item.url);
              if (parsed2.paragraphs.length > parsed.paragraphs.length) {
                parsed = parsed2;
              }
            }
          } catch {
            // graceful fallback
          }
        }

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
        <ReadingProgressBar />
        <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-8 space-y-10">
          {/* Consistent Minimal Reader Top Bar with A- / A / A+ */}
          <ReaderTopBar
            backLabel="Live News"
            breadcrumb={`${activeArticle.source} · ${activeArticle.readMinutes ?? 3} mnt baca`}
            onBack={() => {
              setActiveArticle(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            sourceUrl={activeArticle.url}
            sourceLabel="Sumber Asli"
          />

          {/* Clean Centered Magazine Article */}
          <article className="mx-auto max-w-[70ch] space-y-8">
            <header className="space-y-5 pb-7 border-b border-white/[0.07]">
              <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs">
                <span className={activeArticle.region === 'indonesia' ? 'text-rose-300' : 'text-sky-300'}>
                  {activeArticle.region === 'indonesia' ? 'Indonesia' : 'Global'}
                </span>
                <span className="text-zinc-700">·</span>
                <span className="text-zinc-300">{activeArticle.source}</span>
                {activeArticle.group && (
                  <>
                    <span className="text-zinc-700">·</span>
                    <span className="text-amber-300">{activeArticle.group}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium tracking-[-0.025em] text-white leading-[1.15]">
                {activeArticle.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono-code text-xs text-zinc-400">
                <span>
                  Oleh <strong className="text-zinc-200 font-medium">{activeArticle.author || activeArticle.source}</strong>
                </span>
                <span className="text-zinc-700">·</span>
                <span>{formatDateBadge(activeArticle.publishedAt)}</span>
                <span className="text-zinc-700">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} weight="light" />
                  {activeArticle.readMinutes ?? 3} mnt baca
                </span>
              </div>
            </header>

            {heroPhoto && (
              <figure className="rounded-xl border border-white/[0.08] bg-[#0D0D11] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setLightboxImg({ src: heroPhoto, alt: activeArticle.title })}
                  className="group relative block w-full overflow-hidden cursor-zoom-in"
                >
                  <img
                    src={heroPhoto}
                    alt={activeArticle.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[480px] object-cover"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-[#09090B]/85 border border-white/[0.14] px-2.5 py-1 font-mono-code text-[10px] text-zinc-200">
                    <ImageIcon size={12} weight="light" />
                    Perbesar
                  </span>
                </button>
                <figcaption className="px-4 py-2.5 border-t border-white/[0.06] text-xs text-zinc-400 flex items-center justify-between gap-4">
                  <span className="truncate">{activeArticle.title}</span>
                  <span className="shrink-0 text-zinc-500">{activeArticle.source}</span>
                </figcaption>
              </figure>
            )}

            {activeArticle.summary && (
              <p className="reader-prose text-zinc-200 font-medium border-l-2 border-emerald-400/50 pl-5">
                {activeArticle.summary}
              </p>
            )}

            {isHydrating && (
              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#101014] px-4 py-3.5 font-mono-code text-xs text-emerald-300">
                <ArrowsClockwise size={14} weight="light" className="animate-spin" />
                <span>Mengambil isi berita lengkap secara realtime...</span>
              </div>
            )}

            {paragraphs.length > 0 ? (
              <div className="space-y-5">
                {paragraphs.map((block, idx) => {
                  if (block.startsWith('## ')) {
                    return (
                      <h2
                        key={idx}
                        className="font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-white pt-6 pb-2 border-b border-white/[0.07]"
                      >
                        {block.slice(3)}
                      </h2>
                    );
                  }
                  if (block.startsWith('> ')) {
                    return (
                      <blockquote
                        key={idx}
                        className="rounded-r-xl border-l-2 border-emerald-400/50 bg-white/[0.025] px-5 py-3.5 reader-prose italic text-zinc-300"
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
                        className="rounded-xl border border-white/[0.08] bg-[#0D0D11] p-4 overflow-x-auto font-mono-code text-[13px] text-emerald-300 leading-relaxed"
                      >
                        <code>{code}</code>
                      </pre>
                    );
                  }
                  return (
                    <p key={idx} className="reader-prose">
                      {block}
                    </p>
                  );
                })}
              </div>
            ) : (
              !isHydrating && (
                <div className="rounded-xl border border-white/[0.08] bg-[#101014] p-6 space-y-3">
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Publisher ini membatasi ekstraksi teks penuh dari sisi klien. Ringkasan utama
                    ditampilkan di atas, dan Anda dapat membuka halaman asli secara langsung.
                  </p>
                  <a
                    href={activeArticle.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-2 text-xs text-zinc-100"
                  >
                    <span>Buka di {activeArticle.source}</span>
                    <ArrowSquareOut size={13} weight="light" />
                  </a>
                </div>
              )
            )}

            {extraPhotos.length > 0 && (
              <div className="pt-6 space-y-4">
                <p className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  Foto Artikel ({extraPhotos.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {extraPhotos.map((img, i) => (
                    <button
                      key={img.src + i}
                      type="button"
                      onClick={() => setLightboxImg(img)}
                      className="rounded-xl border border-white/[0.08] bg-[#101014] overflow-hidden text-left cursor-zoom-in"
                    >
                      <img
                        src={img.src}
                        alt={img.alt || activeArticle.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-44 object-cover"
                      />
                      {img.alt && (
                        <p className="px-3 py-2 text-[11px] text-zinc-400 truncate">{img.alt}</p>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-8 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {activeArticle.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-white/[0.04] px-2.5 py-1 font-mono-code text-[11px] text-zinc-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              <a
                href={activeArticle.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white"
              >
                <span>Kunjungi Sumber Asli</span>
                <ArrowSquareOut size={13} weight="light" />
              </a>
            </div>
          </article>

          {relatedStories.length > 0 && (
            <div className="mx-auto max-w-[70ch] pt-8 border-t border-white/[0.07] space-y-5">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Berita Terkait
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {relatedStories.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => openArticleInApp(rel)}
                    className="rounded-xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] overflow-hidden text-left cursor-pointer transition-colors"
                  >
                    <NewsCoverFrame item={rel} heightClass="h-28" />
                    <div className="p-3.5 space-y-1.5">
                      <span className="font-mono-code text-[10px] text-zinc-500 block">
                        {rel.source}
                      </span>
                      <h3 className="font-display text-sm font-medium text-zinc-100 line-clamp-2 leading-snug">
                        {rel.title}
                      </h3>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {lightboxImg && (
          <div
            onClick={() => setLightboxImg(null)}
            className="fixed inset-0 z-50 bg-[#050505]/94 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              className="fixed top-6 right-6 w-10 h-10 rounded-lg bg-[#101014] border border-white/[0.12] flex items-center justify-center text-white cursor-pointer"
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
                className="max-h-[78dvh] w-auto rounded-xl border border-white/[0.1] object-contain"
              />
              {lightboxImg.alt && (
                <figcaption className="text-xs text-zinc-300 text-center max-w-2xl">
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
    <section className="min-h-[100dvh] pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
        {/* Compact Clean Header (consistent max-w-6xl) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono-code text-xs text-rose-300">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
              <span>REALTIME CYBER &amp; BREACH NEWSROOM</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white">
              Berita Kebocoran Data &amp; Insiden Siber
            </h1>
            <p className="font-mono-code text-xs text-zinc-400">
              {counts.all} laporan · {counts.indonesia} Indonesia · {counts.global} Global ·{' '}
              {counts.withImages} foto editorial · baca penuh di web
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => fetchLiveUpdates(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-60 text-zinc-950 px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer"
            >
              <ArrowsClockwise
                size={13}
                weight="light"
                className={refreshing ? 'animate-spin' : ''}
              />
              <span>{refreshing ? 'Sync...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoLive((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono-code text-xs cursor-pointer transition-colors ${
                autoLive
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  : 'border-white/[0.08] bg-[#101014] text-zinc-400'
              }`}
            >
              {autoLive ? <Pause size={12} weight="light" /> : <Play size={12} weight="light" />}
              <span>{autoLive ? `Auto · ${countdown}s` : 'Paused'}</span>
            </button>

            <span className="font-mono-code text-[11px] text-zinc-500 px-1">
              {formatRelativeTime(lastSyncedAt || bundle?.updatedAt || '')}
            </span>
          </div>
        </div>

        {/* Single-Row Filter & Search Bar */}
        <div className="rounded-xl border border-white/[0.075] bg-[#101014] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Semua', count: counts.all },
                { id: 'indonesia', label: 'Indonesia', count: counts.indonesia },
                { id: 'global', label: 'Global', count: counts.global },
                { id: 'ransomware', label: 'RansomWatch', count: counts.ransomware },
                { id: 'advisory', label: 'CISA', count: counts.advisory },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono-code text-xs border cursor-pointer transition-colors ${
                  filter === tab.id
                    ? 'border-white/20 bg-white text-zinc-950 font-medium'
                    : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className={filter === tab.id ? 'text-zinc-600' : 'text-zinc-500'}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <MagnifyingGlass
              size={14}
              weight="light"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari berita, ransomware, CVE..."
              className="w-full rounded-lg border border-white/[0.08] bg-[#09090B] focus:border-white/[0.2] pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        {loading && mergedItems.length === 0 ? (
          <div className="rounded-xl border border-white/[0.075] bg-[#101014] p-14 text-center font-mono-code text-xs text-zinc-400">
            MENYINKRONKAN FEED BERITA SIBER...
          </div>
        ) : pageItems.length === 0 ? (
          <div className="rounded-xl border border-white/[0.075] bg-[#101014] p-14 text-center text-sm text-zinc-400">
            Tidak ada berita insiden yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Clean Lead Bento on Page 1 (8-col lead photo + 4-col 2 photo spotlights) */}
            {showHeroBento && leadStory && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <article
                  role="button"
                  tabIndex={0}
                  onClick={() => openArticleInApp(leadStory)}
                  onKeyDown={(e) => e.key === 'Enter' && openArticleInApp(leadStory)}
                  className="group lg:col-span-8 rounded-2xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] overflow-hidden flex flex-col justify-between transition-colors cursor-pointer"
                >
                  <div>
                    <NewsCoverFrame
                      item={leadStory}
                      heightClass="h-60 sm:h-72"
                      priority
                    />
                    <div className="p-6 space-y-3">
                      <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs text-zinc-400">
                        <span className="text-zinc-200 font-medium">{leadStory.source}</span>
                        <span className="text-zinc-700">·</span>
                        <span>{formatRelativeTime(leadStory.publishedAt)}</span>
                        <span className="text-zinc-700">·</span>
                        <span>{leadStory.readMinutes ?? 3} mnt baca</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white leading-snug">
                        {leadStory.title}
                      </h2>
                      {leadStory.summary && (
                        <p className="text-sm text-zinc-400 leading-relaxed line-clamp-2">
                          {cleanNewsSummary(leadStory.summary)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="px-6 py-3.5 border-t border-white/[0.06] flex items-center justify-between font-mono-code text-xs">
                    <span className="text-zinc-500">
                      {leadStory.tags.slice(0, 3).map((t) => `#${t}`).join(' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-200 group-hover:text-emerald-300">
                      <span>Baca</span>
                      <ArrowUpRight size={13} weight="light" />
                    </span>
                  </div>
                </article>

                <div className="lg:col-span-4 flex flex-col gap-5">
                  {sideStories.map((story) => (
                    <article
                      key={story.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openArticleInApp(story)}
                      onKeyDown={(e) => e.key === 'Enter' && openArticleInApp(story)}
                      className="group flex-1 rounded-2xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] overflow-hidden flex flex-col justify-between transition-colors cursor-pointer"
                    >
                      <div>
                        <NewsCoverFrame item={story} heightClass="h-36" />
                        <div className="p-4 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 font-mono-code text-[11px] text-zinc-500">
                            <span className="text-zinc-300 truncate">{story.source}</span>
                            <span className="shrink-0">{formatRelativeTime(story.publishedAt)}</span>
                          </div>
                          <h3 className="font-display text-base font-medium text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
                            {story.title}
                          </h3>
                        </div>
                      </div>
                      <div className="px-4 py-2.5 border-t border-white/[0.06] flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
                        <span>{story.readMinutes ?? 2} mnt baca</span>
                        <span className="inline-flex items-center gap-1 text-zinc-200 group-hover:text-emerald-300">
                          <span>Baca</span>
                          <ArrowUpRight size={12} weight="light" />
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Clean Uniform 3-Column Feed Grid (No fake repeated banners or stretched voids) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
              {gridItems.map((item) => {
                const summary = cleanNewsSummary(item.summary);
                const isId = item.region === 'indonesia';
                const isRw = item.kind === 'ransomware-watch';
                const isAdv = item.kind === 'advisory';
                return (
                  <article
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openArticleInApp(item)}
                    onKeyDown={(e) => e.key === 'Enter' && openArticleInApp(item)}
                    className="group rounded-xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] hover:bg-[#14141A] overflow-hidden flex flex-col justify-between transition-colors cursor-pointer"
                  >
                    <div>
                      <NewsCoverFrame item={item} heightClass="h-40" />

                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 font-mono-code text-[11px] text-zinc-500">
                          <span className="truncate flex items-center gap-1.5 min-w-0">
                            {!item.coverImage && (
                              <span
                                className={
                                  isRw
                                    ? 'text-amber-300'
                                    : isAdv
                                      ? 'text-emerald-400'
                                      : isId
                                        ? 'text-rose-300'
                                        : 'text-sky-300'
                                }
                              >
                                {isRw ? item.group || 'RansomWatch' : isId ? 'ID' : 'Global'} ·
                              </span>
                            )}
                            <span className="text-zinc-300 truncate">{item.source}</span>
                          </span>
                          <span className="shrink-0">{formatRelativeTime(item.publishedAt)}</span>
                        </div>

                        <h3 className="font-display text-base font-medium text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
                          {item.title}
                        </h3>

                        {summary && (
                          <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
                            {summary}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 py-3 border-t border-white/[0.06] flex items-center justify-between gap-2 font-mono-code text-[11px] text-zinc-500">
                      <span>{item.readMinutes ?? 2} mnt baca</span>
                      <span className="inline-flex items-center gap-1 text-zinc-300 group-hover:text-emerald-300">
                        <span>Baca</span>
                        <ArrowUpRight size={12} weight="light" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="rounded-xl border border-white/[0.075] bg-[#101014] px-4 py-3 flex items-center justify-between font-mono-code text-xs text-zinc-400">
                <span>
                  Halaman <strong className="text-white">{safePage}</strong> / {totalPages} ·{' '}
                  {filtered.length} berita
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowLeft size={12} weight="light" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                  >
                    <span>Next</span>
                    <ArrowRight size={12} weight="light" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

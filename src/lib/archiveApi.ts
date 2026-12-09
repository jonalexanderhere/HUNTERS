import type {
  ArchiveCatalog,
  ArchiveCategory,
  ArchiveSearchEntry,
  ArchiveTopicDetail,
  SavedBookmark,
} from '../types/archive';

export const ARCHIVE_CATEGORIES: ArchiveCategory[] = [
  'All',
  'Injection & Parsing',
  'Client-Side & Browser',
  'Auth & Access Logic',
  'Network & Infrastructure',
  'Runtime & File Handling',
  'Methodology & Reference',
];

let catalogCache: ArchiveCatalog | null = null;
let searchIndexCache: ArchiveSearchEntry[] | null = null;
const topicCache = new Map<string, ArchiveTopicDetail>();
const markdownCache = new Map<string, string>();

export async function loadArchiveCatalog(): Promise<ArchiveCatalog> {
  if (catalogCache) return catalogCache;
  const res = await fetch('/archive/catalog.json');
  if (!res.ok) {
    throw new Error(`Gagal memuat katalog write-up (${res.status})`);
  }
  const data = (await res.json()) as ArchiveCatalog;
  catalogCache = data;
  return data;
}

export async function loadSearchIndex(): Promise<ArchiveSearchEntry[]> {
  if (searchIndexCache) return searchIndexCache;
  const res = await fetch('/archive/search-index.json');
  if (!res.ok) {
    throw new Error(`Gagal memuat indeks pencarian (${res.status})`);
  }
  const data = (await res.json()) as ArchiveSearchEntry[];
  searchIndexCache = data;
  return data;
}

export async function loadTopicDetail(slug: string): Promise<ArchiveTopicDetail> {
  const cached = topicCache.get(slug);
  if (cached) return cached;
  const res = await fetch(`/archive/topics/${encodeURIComponent(slug)}.json`);
  if (!res.ok) {
    throw new Error(`Topik write-up "${slug}" tidak ditemukan (${res.status})`);
  }
  const data = (await res.json()) as ArchiveTopicDetail;
  topicCache.set(slug, data);
  return data;
}

export async function loadTopicMarkdown(slug: string): Promise<string> {
  const cached = markdownCache.get(slug);
  if (cached) return cached;
  const res = await fetch(`/archive/markdown/${encodeURIComponent(slug)}.md`);
  if (!res.ok) {
    throw new Error(`Dokumen Markdown "${slug}" tidak tersedia (${res.status})`);
  }
  const text = await res.text();
  markdownCache.set(slug, text);
  return text;
}

const BOOKMARK_STORAGE_KEY = 'hunters_wu_bookmarks_v1';

export function readStoredBookmarks(): SavedBookmark[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedBookmark[]) : [];
  } catch {
    return [];
  }
}

export function writeStoredBookmarks(items: SavedBookmark[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota failure
  }
}

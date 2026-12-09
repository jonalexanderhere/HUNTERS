import type {
  ArchiveCatalog,
  ArchiveCategory,
  ArchiveSearchEntry,
  ArchiveTopicDetail,
  BountyDirectoryBundle,
  BreachNewsBundle,
  BypassCategoryEntry,
  CommunityWriteupsBundle,
  CsirtIndonesiaBundle,
  CtfArticleDetail,
  CveLibraryBundle,
  DisclosedReportDetail,
  LabWriteupDetail,
  LabWriteupsIndexBundle,
  ProgramsBundle,
  ReportsIndexBundle,
  SavedBookmark,
  ToolsDirectoryBundle,
  VaultArticleDetail,
  VaultManifest,
  VaultRecord,
  VaultSourceId,
  VulnClassEntry,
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
let classesCache: VulnClassEntry[] | null = null;
let bypassesCache: BypassCategoryEntry[] | null = null;
let cvesCache: CveLibraryBundle | null = null;
let programsCache: ProgramsBundle | null = null;
let bountyDirectoryCache: BountyDirectoryBundle | null = null;
let toolsDirectoryCache: ToolsDirectoryBundle | null = null;
let breachNewsCache: BreachNewsBundle | null = null;
let csirtIndonesiaCache: CsirtIndonesiaBundle | null = null;

export const GITHUB_REPO_URL = 'https://github.com/jonalexanderhere/HUNTERS';
let reportsIndexCache: ReportsIndexBundle | null = null;
let labWriteupsIndexCache: LabWriteupsIndexBundle | null = null;
let communityWriteupsCache: CommunityWriteupsBundle | null = null;
let vaultManifestCache: VaultManifest | null = null;

const vaultSourceCache = new Map<string, VaultRecord[]>();
const vaultArticleShardCache = new Map<number, Record<string, VaultArticleDetail>>();
const ctfArticleShardCache = new Map<number, Record<string, CtfArticleDetail>>();
const topicCache = new Map<string, ArchiveTopicDetail>();
const markdownCache = new Map<string, string>();
const reportShardCache = new Map<number, Record<string, DisclosedReportDetail>>();
const labShardCache = new Map<number, Record<string, LabWriteupDetail>>();

export async function loadVaultManifest(): Promise<VaultManifest> {
  if (vaultManifestCache) return vaultManifestCache;
  const res = await fetch('/archive/vault/manifest.json');
  if (!res.ok) throw new Error(`Gagal memuat manifest vault (${res.status})`);
  const data = (await res.json()) as VaultManifest;
  vaultManifestCache = data;
  return data;
}

export async function loadVaultSource(
  source: Exclude<VaultSourceId, 'all' | 'labs'>
): Promise<VaultRecord[]> {
  const cached = vaultSourceCache.get(source);
  if (cached) return cached;
  const filename = source === 'github' ? 'github-curated.json' : `${source}.json`;
  const res = await fetch(`/archive/vault/${filename}`);
  if (!res.ok) throw new Error(`Gagal memuat sumber "${source}" (${res.status})`);
  const data = (await res.json()) as VaultRecord[];
  vaultSourceCache.set(source, data);
  return data;
}

export async function loadVaultArticleDetail(
  id: string,
  shardHint?: number
): Promise<VaultArticleDetail | null> {
  if (shardHint != null) {
    let shard = vaultArticleShardCache.get(shardHint);
    if (!shard) {
      const res = await fetch(`/archive/vault/articles/shard-${shardHint}.json`);
      if (res.ok) {
        shard = (await res.json()) as Record<string, VaultArticleDetail>;
        vaultArticleShardCache.set(shardHint, shard);
      }
    }
    if (shard?.[id]) return shard[id];
  }

  // Fallback: look up shard from lampungcysec vault records
  const rows = await loadVaultSource('lampungcysec').catch(() => []);
  const found = rows.find((r) => r.id === id);
  const shardIdx = found?.articleShard;
  if (shardIdx == null) return null;
  let shard = vaultArticleShardCache.get(shardIdx);
  if (!shard) {
    const res = await fetch(`/archive/vault/articles/shard-${shardIdx}.json`);
    if (res.ok) {
      shard = (await res.json()) as Record<string, VaultArticleDetail>;
      vaultArticleShardCache.set(shardIdx, shard);
    }
  }
  return shard?.[id] ?? null;
}

export async function loadCtfArticleDetail(
  id: string,
  shardHint?: number
): Promise<CtfArticleDetail | null> {
  if (shardHint != null) {
    let shard = ctfArticleShardCache.get(shardHint);
    if (!shard) {
      const res = await fetch(`/archive/vault/ctf-articles/shard-${shardHint}.json`);
      if (res.ok) {
        shard = (await res.json()) as Record<string, CtfArticleDetail>;
        ctfArticleShardCache.set(shardHint, shard);
      }
    }
    if (shard?.[id]) return shard[id];
  }

  const rows = await loadVaultSource('ctf').catch(() => []);
  const found = rows.find((r) => r.id === id);
  const shardIdx = found?.ctfShard;
  if (shardIdx == null) return null;
  let shard = ctfArticleShardCache.get(shardIdx);
  if (!shard) {
    const res = await fetch(`/archive/vault/ctf-articles/shard-${shardIdx}.json`);
    if (res.ok) {
      shard = (await res.json()) as Record<string, CtfArticleDetail>;
      ctfArticleShardCache.set(shardIdx, shard);
    }
  }
  return shard?.[id] ?? null;
}

export async function loadArchiveCatalog(): Promise<ArchiveCatalog> {
  if (catalogCache) return catalogCache;
  const res = await fetch('/archive/catalog.json');
  if (!res.ok) throw new Error(`Gagal memuat katalog write-up (${res.status})`);
  const data = (await res.json()) as ArchiveCatalog;
  catalogCache = data;
  return data;
}

export async function loadSearchIndex(): Promise<ArchiveSearchEntry[]> {
  if (searchIndexCache) return searchIndexCache;
  const res = await fetch('/archive/search-index.json');
  if (!res.ok) throw new Error(`Gagal memuat indeks pencarian (${res.status})`);
  const data = (await res.json()) as ArchiveSearchEntry[];
  searchIndexCache = data;
  return data;
}

export async function loadTopicDetail(slug: string): Promise<ArchiveTopicDetail> {
  const cached = topicCache.get(slug);
  if (cached) return cached;
  const res = await fetch(`/archive/topics/${encodeURIComponent(slug)}.json`);
  if (!res.ok) throw new Error(`Topik write-up "${slug}" tidak ditemukan (${res.status})`);
  const data = (await res.json()) as ArchiveTopicDetail;
  topicCache.set(slug, data);
  return data;
}

export async function loadTopicMarkdown(slug: string): Promise<string> {
  const cached = markdownCache.get(slug);
  if (cached) return cached;
  const res = await fetch(`/archive/markdown/${encodeURIComponent(slug)}.md`);
  if (!res.ok) throw new Error(`Dokumen Markdown "${slug}" tidak tersedia (${res.status})`);
  const text = await res.text();
  markdownCache.set(slug, text);
  return text;
}

export async function loadLabWriteupsIndex(): Promise<LabWriteupsIndexBundle> {
  if (labWriteupsIndexCache) return labWriteupsIndexCache;
  const res = await fetch('/archive/lab-writeups-index.json');
  if (!res.ok) throw new Error(`Gagal memuat indeks Lab Write-Ups (${res.status})`);
  const data = (await res.json()) as LabWriteupsIndexBundle;
  labWriteupsIndexCache = data;
  return data;
}

export async function loadLabWriteupDetail(
  slug: string,
  shardHint?: number
): Promise<LabWriteupDetail | null> {
  if (shardHint != null) {
    let shard = labShardCache.get(shardHint);
    if (!shard) {
      const res = await fetch(`/archive/lab-writeups/shard-${shardHint}.json`);
      if (res.ok) {
        shard = (await res.json()) as Record<string, LabWriteupDetail>;
        labShardCache.set(shardHint, shard);
      }
    }
    if (shard?.[slug]) return shard[slug];
  }

  const idx = await loadLabWriteupsIndex().catch(() => null);
  const found = idx?.articles.find((a) => a.slug === slug);
  if (!found) return null;
  let shard = labShardCache.get(found.shard);
  if (!shard) {
    const res = await fetch(`/archive/lab-writeups/shard-${found.shard}.json`);
    if (res.ok) {
      shard = (await res.json()) as Record<string, LabWriteupDetail>;
      labShardCache.set(found.shard, shard);
    }
  }
  return shard?.[slug] ?? null;
}

export async function loadCommunityWriteups(): Promise<CommunityWriteupsBundle> {
  if (communityWriteupsCache) return communityWriteupsCache;
  const res = await fetch('/archive/community-writeups.json');
  if (!res.ok) throw new Error(`Gagal memuat indeks komunitas (${res.status})`);
  const data = (await res.json()) as CommunityWriteupsBundle;
  communityWriteupsCache = data;
  return data;
}

export async function loadVulnClasses(): Promise<VulnClassEntry[]> {
  if (classesCache) return classesCache;
  const res = await fetch('/archive/classes.json');
  if (!res.ok) throw new Error(`Gagal memuat kelas kerentanan (${res.status})`);
  const data = (await res.json()) as VulnClassEntry[];
  classesCache = data;
  return data;
}

export async function loadBypasses(): Promise<BypassCategoryEntry[]> {
  if (bypassesCache) return bypassesCache;
  const res = await fetch('/archive/bypasses.json');
  if (!res.ok) throw new Error(`Gagal memuat bypass library (${res.status})`);
  const data = (await res.json()) as BypassCategoryEntry[];
  bypassesCache = data;
  return data;
}

export async function loadCveLibrary(): Promise<CveLibraryBundle> {
  if (cvesCache) return cvesCache;
  const res = await fetch('/archive/cves.json');
  if (!res.ok) throw new Error(`Gagal memuat CVE library (${res.status})`);
  const data = (await res.json()) as CveLibraryBundle;
  cvesCache = data;
  return data;
}

export async function loadPrograms(): Promise<ProgramsBundle> {
  if (programsCache) return programsCache;
  const res = await fetch('/archive/programs.json');
  if (!res.ok) throw new Error(`Gagal memuat direktori program (${res.status})`);
  const data = (await res.json()) as ProgramsBundle;
  programsCache = data;
  return data;
}

export async function loadBountyDirectory(): Promise<BountyDirectoryBundle> {
  if (bountyDirectoryCache) return bountyDirectoryCache;
  const res = await fetch('/archive/bounty-directory.json');
  if (!res.ok) throw new Error(`Gagal memuat sumber bug bounty (${res.status})`);
  const data = (await res.json()) as BountyDirectoryBundle;
  bountyDirectoryCache = data;
  return data;
}

export async function loadToolsDirectory(): Promise<ToolsDirectoryBundle> {
  if (toolsDirectoryCache) return toolsDirectoryCache;
  const res = await fetch('/archive/tools.json');
  if (!res.ok) throw new Error(`Gagal memuat daftar tools keamanan (${res.status})`);
  const data = (await res.json()) as ToolsDirectoryBundle;
  toolsDirectoryCache = data;
  return data;
}

export async function loadBreachNews(): Promise<BreachNewsBundle> {
  if (breachNewsCache) return breachNewsCache;
  const res = await fetch('/archive/breach-news.json');
  if (!res.ok) throw new Error(`Gagal memuat berita insiden siber (${res.status})`);
  const data = (await res.json()) as BreachNewsBundle;
  breachNewsCache = data;
  return data;
}

export async function loadCsirtIndonesia(): Promise<CsirtIndonesiaBundle> {
  if (csirtIndonesiaCache) return csirtIndonesiaCache;
  const res = await fetch('/archive/csirt-indonesia.json');
  if (!res.ok) throw new Error(`Gagal memuat direktori CSIRT Indonesia (${res.status})`);
  const data = (await res.json()) as CsirtIndonesiaBundle;
  csirtIndonesiaCache = data;
  return data;
}

export async function loadReportsIndex(): Promise<ReportsIndexBundle> {
  if (reportsIndexCache) return reportsIndexCache;
  const res = await fetch('/archive/reports-index.json');
  if (!res.ok) throw new Error(`Gagal memuat indeks laporan (${res.status})`);
  const data = (await res.json()) as ReportsIndexBundle;
  reportsIndexCache = data;
  return data;
}

export async function loadDisclosedReportDetail(
  reportId: number
): Promise<DisclosedReportDetail | null> {
  const shardIdx = reportId % 20;
  let shard = reportShardCache.get(shardIdx);
  if (!shard) {
    const res = await fetch(`/archive/reports/shard-${shardIdx}.json`);
    if (res.ok) {
      shard = (await res.json()) as Record<string, DisclosedReportDetail>;
      reportShardCache.set(shardIdx, shard);
    }
  }
  return shard?.[String(reportId)] ?? null;
}

const BOOKMARK_STORAGE_KEY = 'hunters_wu_bookmarks_v2';

export function readStoredBookmarks(): SavedBookmark[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw =
      window.localStorage.getItem(BOOKMARK_STORAGE_KEY) ||
      window.localStorage.getItem('hunters_wu_bookmarks_v1');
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

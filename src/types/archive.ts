export type PortalTab =
  | 'home'
  | 'vault'
  | 'breach-news'
  | 'tools'
  | 'payloads'
  | 'bypasses'
  | 'intel'
  | 'creator';

export type VaultSourceId =
  | 'all'
  | 'lampungcysec'
  | 'ctf'
  | 'labs'
  | 'hackerone'
  | 'pentesterland'
  | 'github';

export interface VaultRecord {
  id: string;
  source: Exclude<VaultSourceId, 'all'>;
  sourceLabel: string;
  category: string;
  title: string;
  program: string;
  authors: string;
  bounty: string;
  bountyNum: number;
  url: string;
  date: string;
  year: number;
  upvotes: number;
  tags: string[];
  details?: Record<string, string>;
  canonicalKey?: string;
  reportId?: number;
  hasLocalWriteup?: boolean;
  hasFullArticle?: boolean;
  articleShard?: number;
  fullArticleId?: string;
  hasFullCtf?: boolean;
  ctfShard?: number;
  ctfEvent?: string;
  readingMinutes?: number;
  excerpt?: string;
  labSlug?: string;
  labShard?: number;
  codeCount?: number;
  imageCount?: number;
  coverImage?: string;
}

export interface CtfArticleDetail {
  id: string;
  title: string;
  ctfEvent: string;
  team: string;
  category: string;
  year: number;
  date: string;
  author: string;
  url: string;
  repo: string;
  path: string;
  readingMinutes: number;
  codeCount: number;
  imageCount?: number;
  coverImage?: string;
  tags: string[];
  markdown: string;
}

export interface VaultArticleDetail {
  id: string;
  title: string;
  url: string;
  source: string;
  sourceLabel: string;
  category: string;
  program: string;
  authors: string;
  bounty: string;
  bountyNum: number;
  date: string;
  tags: string[];
  details?: Record<string, string>;
  readingMinutes: number;
  codeCount: number;
  imageCount?: number;
  coverImage?: string;
  excerpt: string;
  blocks: ArchiveContentBlock[];
}

export interface VaultSourceMeta {
  id: Exclude<VaultSourceId, 'all'>;
  label: string;
  count: number;
  bountyUsd: number;
  description: string;
}

export interface VaultDedupReport {
  rawRowsBeforeDedup: number;
  internalDuplicatesRemoved: number;
  crossSourceOverlaps: number;
  uniqueVaultTotal: number;
  perSourceRemoved?: Record<string, number>;
}

export interface VaultManifest {
  totalWriteups: number;
  totalVaultRows: number;
  totalBountyUsd: number;
  fullOfflineCount: number;
  labArticleCount: number;
  labPocBlocks: number;
  localReportWriteupCount: number;
  lampungFullCount?: number;
  ctfFullCount?: number;
  payloadPassageCount: number;
  sources: VaultSourceMeta[];
  lampungCategories: { name: string; count: number; bountyUsd: number }[];
  globalCategories: { name: string; count: number }[];
  dedupReport?: VaultDedupReport;
}

export type ArchiveCategory =
  | 'All'
  | 'Injection & Parsing'
  | 'Client-Side & Browser'
  | 'Auth & Access Logic'
  | 'Network & Infrastructure'
  | 'Runtime & File Handling'
  | 'Methodology & Reference';

export type InlineNode =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  | { t: 'br' }
  | { t: 'strong'; c: InlineNode[] }
  | { t: 'em'; c: InlineNode[] }
  | { t: 'link'; href: string; c: InlineNode[] };

export type ArchiveContentBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; inlines: InlineNode[] }
  | { type: 'blockquote'; blocks: ArchiveContentBlock[] }
  | { type: 'list'; ordered: boolean; items: ArchiveContentBlock[][] }
  | { type: 'code'; language: string; code: string }
  | { type: 'image'; src: string; alt?: string; caption?: string }
  | { type: 'table'; headers: InlineNode[][]; rows: InlineNode[][][] }
  | { type: 'hr' };

export interface ArchiveTopicSummary {
  topic: string;
  slug: string;
  category: Exclude<ArchiveCategory, 'All'>;
  sourceUrl: string;
  passageCount: number;
  codeBlockCount: number;
  tableCount: number;
  referenceCount: number;
  allTitles: string[];
  preview: string;
  markdownPath: string | null;
}

export interface ArchivePassage {
  id: string;
  topic: string;
  topicSlug: string;
  passageNumber: number;
  title: string;
  blocks: ArchiveContentBlock[];
  codeCount: number;
  tableCount: number;
  sourceUrls: string[];
}

export interface ArchiveTopicDetail extends ArchiveTopicSummary {
  passages: ArchivePassage[];
}

export interface ArchiveCatalog {
  source: string;
  scrapedAtUtc: string;
  licenseNote: string;
  usageNote: string;
  topicCount: number;
  passageCount: number;
  codeBlockCount: number;
  tableCount: number;
  referenceCount: number;
  topics: ArchiveTopicSummary[];
}

export interface ArchiveSearchEntry {
  id: string;
  topic: string;
  topicSlug: string;
  category: Exclude<ArchiveCategory, 'All'>;
  passageNumber: number;
  title: string;
  preview: string;
  codePreview: string;
  codeCount: number;
  tableCount: number;
  refCount: number;
}

export interface SavedBookmark {
  id: string;
  kind?: 'topic' | 'passage' | 'report' | 'lab' | 'vault-article' | 'ctf' | 'cve';
  topicSlug: string;
  topic: string;
  passageNumber?: number;
  reportId?: number;
  labSlug?: string;
  labShard?: number;
  vaultArticleId?: string;
  vaultArticleShard?: number;
  ctfId?: string;
  ctfShard?: number;
  cveId?: string;
  title: string;
  savedAt: string;
}

/* === External Research Lab Full Write-Ups & PoCs === */

export interface LabWriteupSummary {
  id: string;
  slug: string;
  shard: number;
  source: string;
  sourceBadge: string;
  title: string;
  url: string;
  publishedAt: string;
  author: string;
  cves: string[];
  tags: string[];
  excerpt: string;
  codeCount: number;
  hasPoc: boolean;
  imageCount?: number;
  coverImage?: string;
  readingMinutes: number;
}

export interface LabWriteupDetail extends LabWriteupSummary {
  blocks: ArchiveContentBlock[];
}

export interface LabWriteupsIndexBundle {
  totalArticles: number;
  totalPocBlocks: number;
  sources: Record<string, number>;
  articles: LabWriteupSummary[];
}

export interface CommunityWriteupItem {
  id: number;
  title: string;
  url: string;
  authors: string[];
  programs: string[];
  bugs: string[];
  bounty: string;
  publishedAt: string;
}

export interface CommunityWriteupsBundle {
  totalCount: number;
  items: CommunityWriteupItem[];
}

/* === Disclosed Reports & Vulnerability Classes === */

export interface FactStat {
  value: string;
  label: string;
}

export interface ReportSummaryItem {
  id: number;
  title: string;
  weakness: string;
  severity: string;
  program: string;
  bounty: string;
  votes: number;
  classSlug?: string;
  className?: string;
  bypassTags?: string[];
  hasLocalWriteup?: boolean;
  summaryPreview?: string;
  reporter?: string;
  disclosedAt?: string;
}

export interface DisclosedReportDetail {
  id: number;
  title: string;
  url: string;
  source: string;
  program: string;
  weakness: string;
  vulnClass: string;
  severity: string;
  bountyUsd: number | null;
  votes: number;
  status: string;
  reporter: string;
  asset: string;
  assetType: string;
  cveIds: string[];
  submittedAt: string;
  disclosedAt: string;
  summary: string;
  writeup: string;
  note?: string;
}

export interface ReportsIndexBundle {
  totalDisclosedOnSite: number;
  indexedCount: number;
  fullLocalWriteupCount: number;
  reports: ReportSummaryItem[];
}

export interface VulnClassEntry {
  slug: string;
  name: string;
  reportCount: number;
  weaknessCount: number;
  bountyTotal: string;
  facts: FactStat[];
  weaknesses: { name: string; count: number }[];
  coOccurring: { name: string; count: number }[];
  topReports: ReportSummaryItem[];
}

/* === Bypass Library === */

export interface BypassCategoryEntry {
  slug: string;
  title: string;
  heading: string;
  description: string;
  reportCount: number;
  reports: ReportSummaryItem[];
}

/* === CVE Library === */

export interface CveCodeCheck {
  language: string;
  code: string;
}

export interface CveExploitRef {
  source: string;
  title: string;
  url: string;
}

export interface CveDetailEntry {
  id: string;
  title: string;
  meta: string;
  severity: string;
  cvss: string;
  epss: string;
  kevNote?: string;
  isKev?: boolean;
  kevDateAdded?: string;
  kevDueDate?: string;
  ransomwareUse?: string;
  requiredAction?: string;
  vendor?: string;
  product?: string;
  cwes?: string[];
  cvssScore?: number;
  epssScore?: number;
  epssPercentile?: string;
  year?: number;
  facts?: FactStat[];
  description?: string;
  impact?: string;
  fix?: string;
  checks?: CveCodeCheck[];
  exploits?: CveExploitRef[];
  references?: string[];
}

export interface CveLibraryBundle {
  facts: FactStat[];
  topProducts: { product: string; checks: number }[];
  cves: CveDetailEntry[];
}

/* === Programs & Attack Surface === */

export interface ProgramDirectoryItem {
  name: string;
  slug: string;
  path: string;
  reportCount: number;
}

export interface ProgramDetailedEntry extends ProgramDirectoryItem {
  bountyTotal: string;
  subdomainCount: number;
  facts: FactStat[];
  subdomainsSample: string[];
  classBreakdown: { name: string; count: number }[];
  topReports: ReportSummaryItem[];
}

export interface ProgramsBundle {
  totalCount: number;
  detailed: ProgramDetailedEntry[];
  directory: ProgramDirectoryItem[];
}

/* === Multi-Source Bug Bounty Directory (BugBountyDirectory + Live Platforms) === */

export interface BountyPlatformSource {
  id: string;
  name: string;
  url: string;
  description: string;
  programCount: number;
  paidCount: number;
}

export interface BountyScopeItem {
  target: string;
  assetType: string;
  eligibleForBounty: boolean;
  maxSeverity?: string;
  instruction?: string;
}

export interface BountyDirectoryProgram {
  id: string;
  name: string;
  slug: string;
  sources: string[];
  directoryUrl: string;
  officialUrl: string;
  description: string;
  categories: string[];
  offersBounty: boolean;
  offersSwag: boolean;
  rewardType: string;
  safeHarbor: boolean;
  managed?: boolean;
  allowsSplitting?: boolean;
  minBounty?: number;
  maxBounty: number;
  rewardTiers: Record<string, string>;
  scopes: string[];
  inScopeDetailed?: BountyScopeItem[];
  outOfScope?: string[];
  scopeCount: number;
  policyExcerpt: string;
  avgResponseHours?: number | null;
  avgBountyHours?: number | null;
  avgResolveHours?: number | null;
  responseEfficiency?: number | null;
  submissionState?: string;
}

export interface BountyDirectoryBundle {
  updatedAt: string;
  totalPrograms: number;
  paidBountyCount: number;
  vdpCount: number;
  totalScopes: number;
  platforms: BountyPlatformSource[];
  programs: BountyDirectoryProgram[];
}

/* === Security & Bug Bounty Tools Directory === */

export interface ToolDirectoryEntry {
  id: string;
  slug: string;
  name: string;
  category: string;
  tags: string[];
  description: string;
  officialUrl: string;
  directoryUrl: string;
  imageUrl: string;
  installCmd: string;
  usageExample: string;
  source: string;
}

export interface ToolsDirectoryBundle {
  updatedAt: string;
  totalTools: number;
  cliToolsCount?: number;
  categories: { name: string; count: number }[];
  sources?: { name: string; count: number }[];
  tools: ToolDirectoryEntry[];
}

/* === Live Breach & Cyber Incident News (Global + Indonesia) === */

export interface BreachNewsImage {
  src: string;
  alt?: string;
}

export interface BreachNewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  region: 'global' | 'indonesia';
  kind: 'breach-news' | 'ransomware-watch' | 'advisory';
  publishedAt: string;
  summary: string;
  tags: string[];
  coverImage?: string;
  images?: BreachNewsImage[];
  author?: string;
  readMinutes?: number;
  content?: string[];
  hasFullContent?: boolean;
  isRealtime?: boolean;
  victim?: string;
  group?: string;
  country?: string;
  sector?: string;
}

export interface BreachNewsBundle {
  updatedAt: string;
  totalItems: number;
  globalCount: number;
  indonesiaCount: number;
  ransomwareCount: number;
  advisoryCount: number;
  withImagesCount?: number;
  fullArticleCount?: number;
  items: BreachNewsItem[];
}

/* === CSIRT Indonesia Directory (Emails, PGP & Certificates) === */

export interface CsirtIndonesiaEntry {
  id: string;
  domain: string;
  name: string;
  sector: string;
  csirtUrl: string;
  email: string;
  emails: string[];
  phone: string;
  pgpKeyUrl: string;
  rfc2350Url: string;
  reportFormUrl: string;
  appreciation: string;
  hasCertificate: boolean;
  notes: string;
  sources: string[];
}

export interface CsirtIndonesiaBundle {
  updatedAt: string;
  totalCsirts: number;
  withEmailCount: number;
  withCertificateCount: number;
  withPgpCount: number;
  sectors: { name: string; count: number }[];
  items: CsirtIndonesiaEntry[];
}

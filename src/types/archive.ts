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
  | { type: 'paragraph'; inlines: InlineNode[] }
  | { type: 'blockquote'; blocks: ArchiveContentBlock[] }
  | { type: 'list'; ordered: boolean; items: ArchiveContentBlock[][] }
  | { type: 'code'; language: string; code: string }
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
  topicSlug: string;
  topic: string;
  passageNumber?: number;
  title: string;
  savedAt: string;
}

export type ArchiveCategory =
  | 'All'
  | 'Injection & Parsing'
  | 'Client-Side & Browser'
  | 'Auth & Access Logic'
  | 'Network & Infrastructure'
  | 'Runtime & File Handling'
  | 'Methodology & Reference';

export interface ArchiveTopicSummary {
  topic: string;
  slug: string;
  category: Exclude<ArchiveCategory, 'All'>;
  sourceUrl: string;
  passageCount: number;
  codeBlockCount: number;
  tableCount: number;
  referenceCount: number;
  sampleTitles: string[];
  preview: string;
  markdownPath: string | null;
}

export interface ArchivePassage {
  id: string;
  topic: string;
  topicSlug: string;
  passageNumber: number;
  title: string;
  text: string;
  codeBlocks: string[];
  tables: string[][][];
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
  codeCount: number;
  tableCount: number;
}

export interface SavedBookmark {
  id: string;
  topicSlug: string;
  topic: string;
  passageNumber?: number;
  title: string;
  savedAt: string;
}

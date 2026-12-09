import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowElbowDownLeft,
  Books,
  Code,
  Database,
  FileText,
  Fire,
  Flask,
  MagnifyingGlass,
  ShieldWarning,
  X,
} from '@phosphor-icons/react';
import type {
  ArchiveSearchEntry,
  ArchiveTopicSummary,
  CveDetailEntry,
  LabWriteupSummary,
  ReportSummaryItem,
  VaultRecord,
} from '../../types/archive';

interface CommandSearchModalProps {
  open: boolean;
  topics: ArchiveTopicSummary[];
  entries: ArchiveSearchEntry[];
  labArticles: LabWriteupSummary[];
  vaultRecords: VaultRecord[];
  reports: ReportSummaryItem[];
  cves: CveDetailEntry[];
  onClose: () => void;
  onSelectTopic: (topicSlug: string, passageNumber?: number) => void;
  onSelectLabArticle: (slug: string, shard?: number) => void;
  onSelectVaultArticle: (id: string, shard?: number) => void;
  onSelectCtfArticle: (id: string, shard?: number) => void;
  onSelectReport: (reportId: number) => void;
  onSelectCveTab: () => void;
}

interface SearchHit {
  key: string;
  kind: 'vault' | 'lab' | 'topic' | 'passage' | 'report' | 'cve';
  title: string;
  subtitle: string;
  topicSlug?: string;
  passageNumber?: number;
  labSlug?: string;
  labShard?: number;
  vaultArticleId?: string;
  vaultArticleShard?: number;
  ctfId?: string;
  ctfShard?: number;
  reportId?: number;
  externalUrl?: string;
  codeCount?: number;
  inApp?: boolean;
}

export function CommandSearchModal({
  open,
  topics,
  entries,
  labArticles,
  vaultRecords,
  reports,
  cves,
  onClose,
  onSelectTopic,
  onSelectLabArticle,
  onSelectVaultArticle,
  onSelectCtfArticle,
  onSelectReport,
  onSelectCveTab,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const topVault: SearchHit[] = vaultRecords.slice(0, 6).map((v) => ({
        key: `v-${v.id}`,
        kind: 'vault',
        title: v.title,
        subtitle: `${v.sourceLabel} · ${v.category}${v.program ? ` · ${v.program}` : ''}${v.bounty ? ` · ${v.bounty}` : ''}`,
        vaultArticleId: v.hasFullArticle ? (v.fullArticleId ?? v.id) : undefined,
        vaultArticleShard: v.articleShard,
        ctfId: v.hasFullCtf ? v.id : undefined,
        ctfShard: v.ctfShard,
        reportId: v.hasLocalWriteup ? v.reportId : undefined,
        labSlug: v.labSlug,
        labShard: v.labShard,
        externalUrl: v.url,
        inApp: Boolean(v.hasFullCtf || v.hasFullArticle || (v.hasLocalWriteup && v.reportId) || v.labSlug),
      }));
      const topLabs: SearchHit[] = labArticles.slice(0, 5).map((a) => ({
        key: `lab-${a.slug}`,
        kind: 'lab',
        labSlug: a.slug,
        labShard: a.shard,
        title: a.title,
        subtitle: `Lab Research · ${a.sourceBadge} · ${a.publishedAt}`,
        codeCount: a.codeCount,
        inApp: true,
      }));
      const topTopics: SearchHit[] = topics.slice(0, 5).map((t) => ({
        key: `topic-${t.slug}`,
        kind: 'topic',
        topicSlug: t.slug,
        title: t.topic,
        subtitle: `Modul Payload · ${t.passageCount} bab write-up`,
        codeCount: t.codeBlockCount,
        inApp: true,
      }));
      return [...topVault, ...topLabs, ...topTopics];
    }

    const vaultMatches: SearchHit[] = [];
    for (const v of vaultRecords) {
      if (vaultMatches.length >= 14) break;
      const hay = `${v.title} ${v.program} ${v.category} ${v.authors} ${v.excerpt ?? ''} ${v.tags.join(' ')}`.toLowerCase();
      if (hay.includes(q)) {
        vaultMatches.push({
          key: `v-${v.id}`,
          kind: 'vault',
          title: v.title,
          subtitle: `${v.sourceLabel} · ${v.category}${v.program ? ` · ${v.program}` : ''}${v.bounty ? ` · ${v.bounty}` : ''}`,
          vaultArticleId: v.hasFullArticle ? (v.fullArticleId ?? v.id) : undefined,
          vaultArticleShard: v.articleShard,
          ctfId: v.hasFullCtf ? v.id : undefined,
          ctfShard: v.ctfShard,
          reportId: v.hasLocalWriteup ? v.reportId : undefined,
          labSlug: v.labSlug,
          labShard: v.labShard,
          externalUrl: v.url,
          codeCount: v.codeCount,
          inApp: Boolean(v.hasFullCtf || v.hasFullArticle || (v.hasLocalWriteup && v.reportId) || v.labSlug),
        });
      }
    }

    const labMatches: SearchHit[] = labArticles
      .filter((a) =>
        `${a.title} ${a.sourceBadge} ${a.cves.join(' ')} ${a.tags.join(' ')} ${a.excerpt}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 8)
      .map((a) => ({
        key: `lab-${a.slug}`,
        kind: 'lab',
        labSlug: a.slug,
        labShard: a.shard,
        title: a.title,
        subtitle: `${a.sourceBadge} Full Write-Up · ${a.publishedAt}`,
        codeCount: a.codeCount,
        inApp: true,
      }));

    const topicMatches: SearchHit[] = topics
      .filter((t) => `${t.topic} ${t.category}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((t) => ({
        key: `topic-${t.slug}`,
        kind: 'topic',
        topicSlug: t.slug,
        title: t.topic,
        subtitle: `Modul Payload · ${t.passageCount} bab write-up`,
        codeCount: t.codeBlockCount,
        inApp: true,
      }));

    const reportMatches: SearchHit[] = [];
    for (const r of reports) {
      if (reportMatches.length >= 8) break;
      if (`${r.id} ${r.title} ${r.program} ${r.weakness}`.toLowerCase().includes(q)) {
        reportMatches.push({
          key: `rep-${r.id}`,
          kind: 'report',
          reportId: r.id,
          title: r.title,
          subtitle: `Bug Bounty WU #${r.id} · ${r.program} · ${r.weakness}`,
          inApp: Boolean(r.hasLocalWriteup),
        });
      }
    }

    const cveMatches: SearchHit[] = cves
      .filter((c) => `${c.id} ${c.title} ${c.meta}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((c) => ({
        key: `cve-${c.id}`,
        kind: 'cve',
        title: `${c.id} — ${c.title}`,
        subtitle: `CVE Library · CVSS ${c.cvss || '-'} · EPSS ${c.epss || '-'}`,
        inApp: true,
      }));

    const passageMatches: SearchHit[] = [];
    for (const e of entries) {
      if (passageMatches.length >= 12) break;
      const hay = `${e.title} ${e.topic} ${e.preview} ${e.codePreview}`.toLowerCase();
      if (hay.includes(q)) {
        passageMatches.push({
          key: `p-${e.id}`,
          kind: 'passage',
          topicSlug: e.topicSlug,
          passageNumber: e.passageNumber,
          title: e.title,
          subtitle: `${e.topic} · Bab #${e.passageNumber}${e.preview ? ` — ${e.preview}` : ''}`,
          codeCount: e.codeCount,
          inApp: true,
        });
      }
    }

    return [
      ...vaultMatches,
      ...labMatches,
      ...topicMatches,
      ...reportMatches,
      ...cveMatches,
      ...passageMatches,
    ];
  }, [query, vaultRecords, labArticles, topics, entries, reports, cves]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeHit = (hit: SearchHit) => {
    if (hit.ctfId) {
      onSelectCtfArticle(hit.ctfId, hit.ctfShard);
    } else if (hit.labSlug) {
      onSelectLabArticle(hit.labSlug, hit.labShard);
    } else if (hit.vaultArticleId) {
      onSelectVaultArticle(hit.vaultArticleId, hit.vaultArticleShard);
    } else if (hit.reportId) {
      onSelectReport(hit.reportId);
    } else if (hit.kind === 'cve') {
      onSelectCveTab();
    } else if (hit.topicSlug) {
      onSelectTopic(hit.topicSlug, hit.passageNumber);
    } else if (hit.externalUrl) {
      window.open(hit.externalUrl, '_blank', 'noopener,noreferrer');
    }
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (hits.length > 0 ? (i + 1) % hits.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (hits.length > 0 ? (i - 1 + hits.length) % hits.length : 0));
      } else if (e.key === 'Enter' && hits[activeIndex]) {
        e.preventDefault();
        executeHit(hits[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Lintas Koleksi"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-zinc-800 bg-[#111113] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800">
          <MagnifyingGlass size={18} weight="light" className="text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari di Vault, LampungCySec, Lab PoC, Payloads, atau CVE..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer shrink-0"
          >
            <X size={14} weight="light" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-1.5">
          {hits.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-400">
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;.
            </div>
          ) : (
            hits.map((hit, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={hit.key}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeHit(hit)}
                  className={`w-full flex items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected ? 'bg-zinc-800/80 text-white' : 'text-zinc-300 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-0.5 w-7 h-7 rounded border border-zinc-800 bg-[#09090B] flex items-center justify-center shrink-0 text-zinc-400">
                      {hit.kind === 'vault' ? (
                        <Database size={14} weight="light" />
                      ) : hit.kind === 'lab' ? (
                        <Flask size={14} weight="light" />
                      ) : hit.kind === 'topic' ? (
                        <Books size={14} weight="light" />
                      ) : hit.kind === 'report' ? (
                        <ShieldWarning size={14} weight="light" />
                      ) : hit.kind === 'cve' ? (
                        <Fire size={14} weight="light" />
                      ) : (
                        <FileText size={14} weight="light" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-100 truncate">{hit.title}</p>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">{hit.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {hit.inApp && (
                      <span className="hidden sm:inline-block rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono-code text-[10px] text-emerald-400">
                        FULL
                      </span>
                    )}
                    {(hit.codeCount ?? 0) > 0 && (
                      <span className="hidden sm:inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
                        <Code size={10} weight="light" />
                        {hit.codeCount}
                      </span>
                    )}
                    <ArrowElbowDownLeft
                      size={13}
                      weight="light"
                      className={selected ? 'text-zinc-200' : 'text-zinc-600'}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-[#0C0C0E] border-t border-zinc-800 flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
          <span>↑↓ Navigasi · Enter Buka · Esc Tutup</span>
          <span>
            {vaultRecords.length.toLocaleString('id-ID')} Vault · {labArticles.length} Lab PoC ·{' '}
            {entries.length.toLocaleString('id-ID')} Payloads
          </span>
        </div>
      </div>
    </div>
  );
}

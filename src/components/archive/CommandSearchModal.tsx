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
  reportId?: number;
  externalUrl?: string;
  codeCount?: number;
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
      const topVault: SearchHit[] = vaultRecords.slice(0, 5).map((v) => ({
        key: `v-${v.id}`,
        kind: 'vault',
        title: v.title,
        subtitle: `${v.sourceLabel} · ${v.category}${v.program ? ` · ${v.program}` : ''}${v.bounty ? ` · ${v.bounty}` : ''}`,
        reportId: v.hasLocalWriteup ? v.reportId : undefined,
        labSlug: v.labSlug,
        labShard: v.labShard,
        externalUrl: v.url,
      }));
      const topLabs: SearchHit[] = labArticles.slice(0, 5).map((a) => ({
        key: `lab-${a.slug}`,
        kind: 'lab',
        labSlug: a.slug,
        labShard: a.shard,
        title: a.title,
        subtitle: `Lab Research · ${a.sourceBadge} · ${a.publishedAt}`,
        codeCount: a.codeCount,
      }));
      const topTopics: SearchHit[] = topics.slice(0, 5).map((t) => ({
        key: `topic-${t.slug}`,
        kind: 'topic',
        topicSlug: t.slug,
        title: t.topic,
        subtitle: `Modul Payload · ${t.passageCount} bab write-up`,
        codeCount: t.codeBlockCount,
      }));
      return [...topVault, ...topLabs, ...topTopics];
    }

    const vaultMatches: SearchHit[] = [];
    for (const v of vaultRecords) {
      if (vaultMatches.length >= 12) break;
      const hay = `${v.title} ${v.program} ${v.category} ${v.authors} ${v.tags.join(' ')}`.toLowerCase();
      if (hay.includes(q)) {
        vaultMatches.push({
          key: `v-${v.id}`,
          kind: 'vault',
          title: v.title,
          subtitle: `${v.sourceLabel} · ${v.category}${v.program ? ` · ${v.program}` : ''}${v.bounty ? ` · ${v.bounty}` : ''}`,
          reportId: v.hasLocalWriteup ? v.reportId : undefined,
          labSlug: v.labSlug,
          labShard: v.labShard,
          externalUrl: v.url,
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
    if (hit.kind === 'lab' || hit.labSlug) {
      if (hit.labSlug) onSelectLabArticle(hit.labSlug, hit.labShard);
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
      aria-label="Spotlight Pencarian Lintas Koleksi"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-xl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl p-1.5 rounded-[2rem] bg-white/[0.05] ring-1 ring-white/[0.14] shadow-[0_30px_100px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rounded-[calc(2rem-0.375rem)] bg-[#0A0A0F] overflow-hidden">
          <div className="flex items-center gap-3 px-4 sm:px-5 py-4 border-b border-white/[0.08]">
            <MagnifyingGlass size={20} weight="light" className="text-rose-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari di Vault, LampungCySec, Lab PoC, Payloads, atau CVE..."
              className="w-full bg-transparent text-sm sm:text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer shrink-0"
            >
              <X size={15} weight="light" />
            </button>
          </div>

          <div className="max-h-[58vh] overflow-y-auto p-2">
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
                    className={`w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors cursor-pointer ${
                      selected ? 'bg-white/[0.09] text-white' : 'text-zinc-300 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ring-1 ${
                          hit.kind === 'vault'
                            ? 'bg-rose-500/15 text-rose-300 ring-rose-500/30'
                            : hit.kind === 'lab'
                              ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
                              : hit.kind === 'topic'
                                ? 'bg-sky-500/15 text-sky-300 ring-sky-500/30'
                                : hit.kind === 'report'
                                  ? 'bg-amber-500/15 text-amber-300 ring-amber-500/30'
                                  : hit.kind === 'cve'
                                    ? 'bg-violet-500/15 text-violet-300 ring-violet-500/30'
                                    : 'bg-white/[0.08] text-zinc-300 ring-white/[0.15]'
                        }`}
                      >
                        {hit.kind === 'vault' ? (
                          <Database size={16} weight="light" />
                        ) : hit.kind === 'lab' ? (
                          <Flask size={16} weight="light" />
                        ) : hit.kind === 'topic' ? (
                          <Books size={16} weight="light" />
                        ) : hit.kind === 'report' ? (
                          <ShieldWarning size={16} weight="light" />
                        ) : hit.kind === 'cve' ? (
                          <Fire size={16} weight="light" />
                        ) : (
                          <FileText size={16} weight="light" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100 truncate">{hit.title}</p>
                        <p className="text-xs text-zinc-400 truncate mt-0.5">{hit.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {(hit.codeCount ?? 0) > 0 && (
                        <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-300 px-2 py-0.5 font-mono-code text-[10px]">
                          <Code size={11} weight="light" />
                          {hit.codeCount} PoC
                        </span>
                      )}
                      <ArrowElbowDownLeft
                        size={14}
                        weight="light"
                        className={selected ? 'text-rose-300' : 'text-zinc-600'}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="px-4 py-2.5 bg-black/40 border-t border-white/[0.06] flex items-center justify-between font-mono-code text-[11px] text-zinc-500">
            <span>↑↓ Navigasi · Enter Buka · Esc Tutup</span>
            <span>
              {vaultRecords.length.toLocaleString('id-ID')} Vault · {labArticles.length} Lab PoC ·{' '}
              {entries.length.toLocaleString('id-ID')} Payloads
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

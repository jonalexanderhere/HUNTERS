import {
  ArrowLeft,
  ArrowSquareOut,
  BookmarkSimple,
  CurrencyDollar,
  ShieldWarning,
  ThumbsUp,
  User,
} from '@phosphor-icons/react';
import type { DisclosedReportDetail, ReportSummaryItem } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { MarkdownProseRenderer } from './MarkdownProseRenderer';

interface DisclosedReportReaderViewProps {
  reportId: number;
  detail: DisclosedReportDetail | null;
  summaryFallback: ReportSummaryItem | null;
  loading: boolean;
  isBookmarked: boolean;
  onBack: () => void;
  onToggleBookmark: () => void;
  onNotify: (msg: string) => void;
}

const SEV_BADGE: Record<string, string> = {
  critical: 'bg-rose-500/20 text-rose-200 ring-rose-500/40',
  high: 'bg-amber-500/20 text-amber-200 ring-amber-500/40',
  medium: 'bg-sky-500/20 text-sky-200 ring-sky-500/40',
  low: 'bg-emerald-500/15 text-emerald-200 ring-emerald-500/30',
  none: 'bg-white/[0.06] text-zinc-300 ring-white/15',
};

export function DisclosedReportReaderView({
  reportId,
  detail,
  summaryFallback,
  loading,
  isBookmarked,
  onBack,
  onToggleBookmark,
  onNotify,
}: DisclosedReportReaderViewProps) {
  if (loading) {
    return (
      <div className="pt-10 pb-20 mx-auto max-w-5xl px-4 sm:px-6">
        <BezelCard innerClassName="p-12 text-center">
          <p className="font-mono-code text-xs uppercase tracking-widest text-zinc-400">
            Memuat laporan write-up #{reportId}...
          </p>
        </BezelCard>
      </div>
    );
  }

  const title = detail?.title || summaryFallback?.title || `Disclosed Report #${reportId}`;
  const program = detail?.program || summaryFallback?.program || 'Public Program';
  const weakness = detail?.weakness || summaryFallback?.weakness || 'Security Report';
  const severity = (detail?.severity || summaryFallback?.severity || 'none').toLowerCase();
  const votes = detail?.votes ?? summaryFallback?.votes ?? 0;
  const bountyDisplay =
    detail?.bountyUsd != null
      ? `$${detail.bountyUsd.toLocaleString('en-US')}`
      : summaryFallback?.bounty || '';

  return (
    <div className="pt-8 pb-20 mx-auto max-w-5xl px-4 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} weight="light" />
          <span>Kembali ke Daftar Laporan</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleBookmark}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
              isBookmarked
                ? 'bg-rose-500/15 text-rose-200 border-rose-500/40'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800'
            }`}
          >
            <BookmarkSimple size={14} weight={isBookmarked ? 'fill' : 'light'} />
            <span>{isBookmarked ? 'Tersimpan' : 'Simpan WU'}</span>
          </button>

          <a
            href={detail?.source || `https://hackerone.com/reports/${reportId}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 transition-colors"
          >
            <span>HackerOne #{reportId}</span>
            <ArrowSquareOut size={14} weight="light" />
          </a>

          <a
            href={`https://hexbrainai.com/report/${reportId}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] ring-1 ring-white/[0.08] px-3.5 py-1.5 text-xs text-zinc-300 transition-colors"
          >
            <span>HexBrain</span>
            <ArrowSquareOut size={14} />
          </a>
        </div>
      </div>

      {/* Report Header */}
      <BezelCard innerClassName="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Eyebrow tone="crimson">{program}</Eyebrow>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono-code text-[10px] uppercase tracking-wider ring-1 ${
              SEV_BADGE[severity] ?? SEV_BADGE.none
            }`}
          >
            <ShieldWarning size={12} />
            {severity}
          </span>
          <Eyebrow>REPORT #{reportId}</Eyebrow>
          {detail?.vulnClass && <Eyebrow tone="emerald">{detail.vulnClass}</Eyebrow>}
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-medium tracking-tight text-[#F4F4F0] leading-snug">
          {title}
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-white/[0.07] font-mono-code text-xs">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
              Weakness / CWE
            </span>
            <span className="text-zinc-200 mt-0.5 block">{weakness}</span>
          </div>

          <div>
            <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
              Bounty &amp; Votes
            </span>
            <span className="text-emerald-300 mt-0.5 inline-flex items-center gap-2">
              {bountyDisplay && (
                <span className="inline-flex items-center gap-0.5 font-semibold">
                  <CurrencyDollar size={13} />
                  {bountyDisplay.replace(/^\$/, '')}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-zinc-300">
                <ThumbsUp size={13} className="text-sky-400" />
                {votes.toLocaleString('id-ID')}
              </span>
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
              Researcher
            </span>
            <span className="text-zinc-200 mt-0.5 inline-flex items-center gap-1">
              <User size={13} className="text-rose-400" />
              {detail?.reporter ? `@${detail.reporter}` : 'Disclosed Researcher'}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
              Disclosed &amp; Asset
            </span>
            <span className="text-zinc-300 mt-0.5 block truncate">
              {detail?.disclosedAt ? detail.disclosedAt.slice(0, 10) : 'Public'}
              {detail?.asset ? ` · ${detail.asset}` : ''}
            </span>
          </div>
        </div>
      </BezelCard>

      {/* Executive Summary if full writeup also exists */}
      {detail?.summary && detail?.writeup && (
        <BezelCard innerClassName="p-6 sm:p-7 space-y-2.5">
          <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-rose-300">
            EXECUTIVE SUMMARY
          </p>
          <MarkdownProseRenderer markdown={detail.summary} onNotify={onNotify} />
        </BezelCard>
      )}

      {/* Full Researcher Write-Up OR Summary-Only Official Disclosure */}
      {detail?.writeup ? (
        <BezelCard innerClassName="p-6 sm:p-8 space-y-4">
          <div className="pb-3 border-b border-white/[0.07] flex items-center justify-between">
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              FULL RESEARCHER WRITE-UP
            </p>
            {detail.cveIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {detail.cveIds.map((cve) => (
                  <span
                    key={cve}
                    className="rounded bg-amber-500/15 text-amber-300 px-2 py-0.5 font-mono-code text-[10px]"
                  >
                    {cve}
                  </span>
                ))}
              </div>
            )}
          </div>
          <MarkdownProseRenderer markdown={detail.writeup} onNotify={onNotify} />
        </BezelCard>
      ) : detail?.summary || detail?.note ? (
        <BezelCard innerClassName="p-6 sm:p-8 space-y-5">
          <div className="pb-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-emerald-300">
              PENJELASAN LENGKAP DISCLOSED REPORT
            </p>
            <span className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
              Summary-Only Public Disclosure · HackerOne #{reportId}
            </span>
          </div>

          {detail.summary && (
            <div className="max-w-[74ch]">
              <MarkdownProseRenderer markdown={detail.summary} onNotify={onNotify} />
            </div>
          )}

          {detail.cveIds.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {detail.cveIds.map((cve) => (
                <span
                  key={cve}
                  className="rounded bg-amber-500/15 text-amber-300 px-2 py-0.5 font-mono-code text-[10px]"
                >
                  {cve}
                </span>
              ))}
            </div>
          )}

          <div className="rounded-lg border border-zinc-800 bg-[#0C0C0E] px-4 py-3 text-xs text-zinc-400 leading-relaxed">
            {detail.note ||
              'Program menerbitkan laporan ini di HackerOne dalam format ringkasan resmi (summary-only disclosure) tanpa lampiran percakapan penuh.'}
          </div>
        </BezelCard>
      ) : (
        <BezelCard innerClassName="p-8 text-center space-y-4">
          <p className="text-sm text-zinc-300 max-w-xl mx-auto leading-relaxed">
            Metadata laporan #{reportId} telah terindeks. Gunakan tautan referensi resmi di bawah untuk meninjau arsip sumber aslinya:
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={`https://hexbrainai.com/report/${reportId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-[#F4F4F0] text-[#050505] px-4 py-2 text-xs font-semibold"
            >
              <span>HexBrain Report #{reportId}</span>
              <ArrowSquareOut size={14} />
            </a>
            <a
              href={`https://hackerone.com/reports/${reportId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 text-zinc-100 px-4 py-2 text-xs font-medium"
            >
              <span>HackerOne #{reportId}</span>
              <ArrowSquareOut size={14} />
            </a>
          </div>
        </BezelCard>
      )}
    </div>
  );
}

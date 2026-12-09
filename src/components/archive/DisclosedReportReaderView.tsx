import {
  ArrowSquareOut,
  CurrencyDollar,
  ShieldWarning,
  ThumbsUp,
  User,
} from '@phosphor-icons/react';
import type { DisclosedReportDetail, ReportSummaryItem } from '../../types/archive';
import { MarkdownProseRenderer } from './MarkdownProseRenderer';
import { ReaderTopBar, ReadingProgressBar } from './ReaderToolbar';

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

const SEV_COLOR: Record<string, string> = {
  critical: 'text-rose-300',
  high: 'text-amber-300',
  medium: 'text-sky-300',
  low: 'text-emerald-300',
  none: 'text-zinc-400',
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
      <div className="pt-12 pb-24 mx-auto max-w-3xl px-4 sm:px-6 text-center">
        <p className="font-mono-code text-xs uppercase tracking-widest text-zinc-500">
          Memuat laporan #{reportId}...
        </p>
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
    <div className="pt-8 pb-28 mx-auto max-w-4xl px-4 sm:px-6 space-y-10">
      <ReadingProgressBar />

      <ReaderTopBar
        backLabel="Daftar Laporan"
        breadcrumb={`${program} / #${reportId}`}
        isBookmarked={isBookmarked}
        onBack={onBack}
        onToggleBookmark={onToggleBookmark}
        sourceUrl={detail?.source || `https://hackerone.com/reports/${reportId}`}
        sourceLabel={`HackerOne #${reportId}`}
        extraLink={{
          href: `https://hexbrainai.com/report/${reportId}`,
          label: 'HexBrain',
        }}
      />

      {/* Centered, distraction-free editorial article */}
      <article className="mx-auto max-w-[70ch] space-y-8">
        <header className="space-y-5 pb-8 border-b border-white/[0.07]">
          <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs">
            <span className="text-zinc-200 font-medium">{program}</span>
            <span className="text-zinc-700">·</span>
            <span className={`inline-flex items-center gap-1 uppercase ${SEV_COLOR[severity] ?? SEV_COLOR.none}`}>
              <ShieldWarning size={13} weight="light" />
              {severity}
            </span>
            <span className="text-zinc-700">·</span>
            <span className="text-zinc-400">#{reportId}</span>
            {detail?.vulnClass && (
              <>
                <span className="text-zinc-700">·</span>
                <span className="text-emerald-400">{detail.vulnClass}</span>
              </>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white leading-[1.16]">
            {title}
          </h1>

          {/* Clean Compact Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 font-mono-code text-xs">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Weakness
              </span>
              <span className="text-zinc-200 mt-0.5 block">{weakness}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Bounty / Votes
              </span>
              <span className="mt-0.5 inline-flex items-center gap-2">
                {bountyDisplay && (
                  <span className="inline-flex items-center gap-0.5 text-emerald-300 font-medium">
                    <CurrencyDollar size={12} weight="light" />
                    {bountyDisplay.replace(/^\$/, '')}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-zinc-400">
                  <ThumbsUp size={12} weight="light" />
                  {votes.toLocaleString('id-ID')}
                </span>
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Researcher
              </span>
              <span className="text-zinc-200 mt-0.5 inline-flex items-center gap-1">
                <User size={12} weight="light" />
                {detail?.reporter ? `@${detail.reporter}` : 'Disclosed'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Disclosed
              </span>
              <span className="text-zinc-300 mt-0.5 block truncate">
                {detail?.disclosedAt ? detail.disclosedAt.slice(0, 10) : 'Public'}
              </span>
            </div>
          </div>
        </header>

        {/* Executive Summary if full writeup also exists */}
        {detail?.summary && detail?.writeup && (
          <section className="rounded-xl border border-white/[0.075] bg-[#101014] p-6 space-y-3">
            <p className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-zinc-400">
              Ringkasan Eksekutif
            </p>
            <MarkdownProseRenderer markdown={detail.summary} onNotify={onNotify} />
          </section>
        )}

        {/* Full Researcher Write-Up OR Official Summary Disclosure */}
        {detail?.writeup ? (
          <section className="space-y-5">
            {detail.cveIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {detail.cveIds.map((cve) => (
                  <span
                    key={cve}
                    className="rounded-md bg-amber-500/12 text-amber-300 px-2.5 py-1 font-mono-code text-xs"
                  >
                    {cve}
                  </span>
                ))}
              </div>
            )}
            <MarkdownProseRenderer markdown={detail.writeup} onNotify={onNotify} />
          </section>
        ) : detail?.summary || detail?.note ? (
          <section className="space-y-6">
            {detail.summary && (
              <MarkdownProseRenderer markdown={detail.summary} onNotify={onNotify} />
            )}

            {detail.cveIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {detail.cveIds.map((cve) => (
                  <span
                    key={cve}
                    className="rounded-md bg-amber-500/12 text-amber-300 px-2.5 py-1 font-mono-code text-xs"
                  >
                    {cve}
                  </span>
                ))}
              </div>
            )}

            <p className="rounded-xl border border-white/[0.07] bg-[#101014] px-5 py-4 text-xs text-zinc-400 leading-relaxed">
              {detail.note ||
                'Program menerbitkan laporan ini di HackerOne dalam format ringkasan resmi (summary-only disclosure).'}
            </p>
          </section>
        ) : (
          <div className="rounded-xl border border-white/[0.075] bg-[#101014] p-8 text-center space-y-4">
            <p className="text-sm text-zinc-300">
              Metadata laporan #{reportId} telah terindeks. Buka referensi resmi di bawah ini:
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href={`https://hackerone.com/reports/${reportId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 text-zinc-950 px-4 py-2 text-xs font-semibold"
              >
                <span>HackerOne #{reportId}</span>
                <ArrowSquareOut size={14} weight="light" />
              </a>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}

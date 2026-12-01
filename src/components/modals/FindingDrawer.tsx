import { useEffect, useState } from 'react';
import { Check, Copy, Terminal, X } from '@phosphor-icons/react';
import type { FindingStatus, Vulnerability } from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { HunterBadge, SeverityBadge, StatusBadge } from '../ui/SeverityBadge';

interface FindingDrawerProps {
  finding: Vulnerability | null;
  canMutateStatus?: boolean;
  onClose: () => void;
  onUpdateStatus: (id: string, status: FindingStatus) => void;
  onNotify: (message: string) => void;
}

const ALL_STATUSES: FindingStatus[] = ['Open', 'In Remediation', 'Patched', 'Verified'];

export function FindingDrawer({
  finding,
  canMutateStatus = false,
  onClose,
  onUpdateStatus,
  onNotify,
}: FindingDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!finding) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [finding, onClose]);

  if (!finding) return null;

  const handleCopyPoc = async () => {
    try {
      await navigator.clipboard.writeText(finding.pocRequest);
      setCopied(true);
      onNotify(`PoC ${finding.id} disalin ke clipboard`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Gagal menyalin ke clipboard browser');
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail temuan ${finding.id}`}
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-xl transition-opacity duration-300"
      />

      <aside className="relative z-10 w-full max-w-2xl h-full p-3 sm:p-5 overflow-y-auto">
        <BezelCard className="min-h-full" innerClassName="p-6 sm:p-8 flex flex-col gap-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/[0.07]">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <span className="font-mono-code text-xs text-zinc-400">{finding.id}</span>
                <SeverityBadge severity={finding.severity} />
                <StatusBadge status={finding.status} />
                <HunterBadge hunter={finding.hunter} />
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-medium tracking-tight text-white">
                {finding.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail temuan"
              className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] flex items-center justify-center text-zinc-300 hover:text-white transition-colors duration-300 shrink-0 cursor-pointer"
            >
              <X size={16} weight="light" />
            </button>
          </div>

          {/* Technical Telemetry Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-3.5">
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                CVSS v3.1
              </span>
              <span className="font-display text-2xl font-semibold text-rose-300 tabular-nums mt-0.5 block">
                {finding.cvssScore.toFixed(1)}
              </span>
            </div>
            <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-3.5">
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                CWE ID
              </span>
              <span className="font-mono-code text-sm font-medium text-zinc-100 mt-1.5 block">
                {finding.cwe}
              </span>
            </div>
            <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-3.5">
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                Category
              </span>
              <span className="text-xs font-medium text-zinc-200 mt-1.5 block">
                {finding.category}
              </span>
            </div>
            <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-3.5">
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                Discovered
              </span>
              <span className="font-mono-code text-xs text-zinc-200 mt-1.5 block">
                {finding.discoveredAt}
              </span>
            </div>
          </div>

          {/* Target & Vector */}
          <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-4 space-y-2">
            <div>
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                Affected Target &amp; Endpoint
              </span>
              <p className="font-mono-code text-xs sm:text-sm text-zinc-100 break-all mt-0.5">
                https://{finding.targetDomain} — {finding.endpoint}
              </p>
            </div>
            <div>
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-zinc-500 block">
                CVSS Vector
              </span>
              <p className="font-mono-code text-xs text-zinc-400 break-all mt-0.5">
                {finding.cvssVector}
              </p>
            </div>
          </div>

          {/* Status Mutator */}
          <div>
            <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block mb-2.5">
              Remediation Status
            </span>
            {canMutateStatus ? (
              <div className="flex flex-wrap gap-2">
                {ALL_STATUSES.map((st) => {
                  const active = finding.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateStatus(finding.id, st)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-[background-color,color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                        active
                          ? 'bg-[#F4F4F0] text-[#050505]'
                          : 'bg-white/[0.04] ring-1 ring-white/[0.08] text-zinc-300 hover:bg-white/[0.09]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] px-4 py-3 flex items-center justify-between gap-3">
                <StatusBadge status={finding.status} />
                <span className="font-mono-code text-[10px] text-zinc-500">
                  Operator session required to update status
                </span>
              </div>
            )}
          </div>

          {/* Summary & Impact */}
          <div className="space-y-4">
            <div>
              <h3 className="font-mono-code text-[11px] uppercase tracking-[0.18em] text-zinc-400 mb-1.5">
                Technical Summary
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed">{finding.summary}</p>
            </div>

            <div>
              <h3 className="font-mono-code text-[11px] uppercase tracking-[0.18em] text-rose-400 mb-1.5">
                Business &amp; Security Impact
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed">{finding.impact}</p>
            </div>
          </div>

          {/* Sanitized PoC */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-[0.18em] text-zinc-400">
                <Terminal size={14} weight="light" />
                Sanitized Proof of Concept
              </span>
              <button
                type="button"
                onClick={handleCopyPoc}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.08] px-3 py-1 font-mono-code text-[11px] text-zinc-200 cursor-pointer transition-colors duration-300"
              >
                {copied ? <Check size={13} weight="light" /> : <Copy size={13} weight="light" />}
                <span>{copied ? 'Copied' : 'Copy PoC'}</span>
              </button>
            </div>
            <pre className="rounded-2xl bg-[#050505] ring-1 ring-white/[0.08] p-4 font-mono-code text-xs text-zinc-300 overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
              {finding.pocRequest}
            </pre>
          </div>

          {/* Remediation Checklist */}
          <div>
            <h3 className="font-mono-code text-[11px] uppercase tracking-[0.18em] text-emerald-400 mb-2.5">
              Recommended Remediation
            </h3>
            <ol className="space-y-2.5">
              {finding.remediation.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-3.5 text-xs sm:text-sm text-zinc-300"
                >
                  <span className="font-mono-code text-[11px] text-emerald-400 mt-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </BezelCard>
      </aside>
    </div>
  );
}

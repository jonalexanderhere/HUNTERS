import { ArrowUpRight, X } from '@phosphor-icons/react';
import type { HunterId, Severity } from '../../types/report';
import { HunterBadge, SeverityBadge } from '../ui/SeverityBadge';

export interface ActiveReportAlert {
  id: string;
  label: string;
  title: string;
  hunter: HunterId;
  severity?: Severity;
  findingId?: string;
}

interface ReportAlertBannerProps {
  alert: ActiveReportAlert | null;
  onInspectFinding: (id: string) => void;
  onDismiss: () => void;
}

export function ReportAlertBanner({
  alert,
  onInspectFinding,
  onDismiss,
}: ReportAlertBannerProps) {
  if (!alert) return null;

  return (
    <div
      key={alert.id}
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-6 right-4 sm:right-6 z-50 w-[calc(100%-2rem)] max-w-md animate-alert-in"
    >
      <div className="p-1.5 rounded-[1.75rem] bg-white/[0.06] ring-1 ring-white/[0.15] backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.7)]">
        <div className="rounded-[calc(1.75rem-0.375rem)] bg-[#0A0A0E]/95 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
          <div className="flex items-start gap-3.5">
            {/* Radar Pulse around H Monogram */}
            <div className="relative w-10 h-10 rounded-full bg-white/[0.04] ring-1 ring-white/[0.1] flex items-center justify-center shrink-0 mt-0.5">
              <span className="animate-radar-pulse absolute inset-0 rounded-full bg-rose-500/35" />
              <img
                src="/logo-h-monogram.png"
                alt="HUNTERS"
                className="relative h-5 w-5 object-contain brightness-125"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-rose-300">
                  {alert.label}
                </span>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Tutup notifikasi"
                  className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={14} weight="light" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <HunterBadge hunter={alert.hunter} />
                {alert.severity && <SeverityBadge severity={alert.severity} />}
                {alert.findingId && (
                  <span className="font-mono-code text-[10px] text-zinc-400">
                    {alert.findingId}
                  </span>
                )}
              </div>

              <p className="mt-1.5 text-xs sm:text-sm font-medium text-zinc-100 line-clamp-2 leading-snug">
                {alert.title}
              </p>

              {alert.findingId && (
                <button
                  type="button"
                  onClick={() => {
                    onInspectFinding(alert.findingId!);
                    onDismiss();
                  }}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-white/[0.08] hover:bg-white/[0.15] px-3 py-1 font-mono-code text-[11px] text-white transition-colors duration-300 cursor-pointer"
                >
                  <span>Inspect Report</span>
                  <ArrowUpRight size={12} weight="light" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

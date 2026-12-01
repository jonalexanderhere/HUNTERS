import { ArrowsClockwise, Export, Printer } from '@phosphor-icons/react';
import type { ReportMetadata } from '../../types/report';
import { BezelCard } from '../ui/BezelCard';

interface FooterProps {
  meta: ReportMetadata;
  dbStatus?: 'connecting' | 'connected' | 'offline';
  isLeader?: boolean;
  onExportMarkdown: () => void;
  onPrintReport: () => void;
  onResetDemoData: () => void;
}

export function Footer({
  meta,
  dbStatus = 'connected',
  isLeader = false,
  onExportMarkdown,
  onPrintReport,
  onResetDemoData,
}: FooterProps) {
  return (
    <footer className="pb-16 pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <BezelCard innerClassName="p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src="/logo-h-monogram.png"
                  alt="HUNTERS H Monogram"
                  className="h-7 w-7 object-contain brightness-125 saturate-115"
                />
                <img
                  src="/logo-hunters.webp"
                  alt="HUNTERS by PhoenixCysec"
                  className="h-8 w-auto object-contain brightness-150 saturate-125 mix-blend-lighten"
                />
                <span className="h-4 w-px bg-white/10" />
                <span className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-zinc-400">
                  PHOENIXCYSEC REPORT
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono-code text-[10px] ring-1 ${
                    dbStatus === 'connected'
                      ? 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/25'
                      : dbStatus === 'connecting'
                        ? 'bg-amber-500/10 text-amber-300 ring-amber-500/25'
                        : 'bg-rose-500/10 text-rose-300 ring-rose-500/25'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      dbStatus === 'connected'
                        ? 'bg-emerald-400'
                        : dbStatus === 'connecting'
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                    }`}
                  />
                  {dbStatus === 'connected'
                    ? 'POSTGRES LIVE'
                    : dbStatus === 'connecting'
                      ? 'DB SYNCING'
                      : 'DB OFFLINE'}
                </span>
              </div>
              <p className="mt-2 text-xs text-zinc-500 max-w-xl leading-relaxed">
                Dokumen {meta.reportId} ({meta.classification}) disusun untuk keperluan mitigasi
                internal oleh tim pengamanan sistem. Disusun bersama oleh unit hunter{' '}
                <span className="font-mono-code text-zinc-300">{meta.leadUnit}</span>.
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onExportMarkdown}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 text-xs text-zinc-200 transition-colors duration-300 cursor-pointer"
              >
                <Export size={14} weight="light" />
                <span>Export .md</span>
              </button>
              <button
                type="button"
                onClick={onPrintReport}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 text-xs text-zinc-200 transition-colors duration-300 cursor-pointer"
              >
                <Printer size={14} weight="light" />
                <span>Print PDF</span>
              </button>
              {isLeader && (
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.03] hover:bg-white/[0.08] ring-1 ring-white/[0.07] px-4 py-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors duration-300 cursor-pointer"
                >
                  <ArrowsClockwise size={14} weight="light" />
                  <span>Clear All Data</span>
                </button>
              )}
            </div>
          </div>
        </BezelCard>
      </div>
    </footer>
  );
}

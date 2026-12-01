import { Export, FileText, HardDrives, ShieldWarning } from '@phosphor-icons/react';
import type { OverallStats, ReportMetadata } from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';

interface HeroOverviewProps {
  meta: ReportMetadata;
  stats: OverallStats;
  scopedTargetsCount: number;
  isAuthenticated?: boolean;
  onInspectFindings: () => void;
  onOpenDashboard: () => void;
  onExportBrief: () => void;
}

export function HeroOverview({
  meta,
  stats,
  scopedTargetsCount,
  isAuthenticated = false,
  onInspectFindings,
  onOpenDashboard,
  onExportBrief,
}: HeroOverviewProps) {
  const postureLabel =
    stats.total === 0
      ? 'STANDBY // NO FINDINGS'
      : stats.openCriticalCount > 0
        ? 'CRITICAL EXPOSURE'
        : stats.counts.High > 0
          ? 'HIGH EXPOSURE'
          : 'ELEVATED';

  const postureColor =
    stats.total === 0
      ? 'text-emerald-300'
      : stats.openCriticalCount > 0
        ? 'text-rose-300'
        : 'text-amber-300';
  return (
    <section
      id="top"
      className="relative min-h-[88dvh] flex flex-col justify-center pt-32 pb-24 md:pt-40 md:pb-28 overflow-hidden"
    >
      {/* Ambient Ethereal Mesh Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[760px] h-[440px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(225,29,72,0.13),rgba(56,189,248,0.04)_55%,transparent_75%)] blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-6 flex items-center gap-3.5">
            <img
              src="/logo-h-monogram.png"
              alt="HUNTERS H Monogram"
              className="h-10 w-10 sm:h-12 sm:w-12 object-contain brightness-125 saturate-115"
            />
            <span className="h-8 w-px bg-white/10" />
            <img
              src="/logo-hunters.webp"
              alt="HUNTERS by PhoenixCysec"
              className="h-10 sm:h-12 w-auto object-contain brightness-150 saturate-125 mix-blend-lighten"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 mb-8">
            <Eyebrow tone="crimson">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              {meta.reportId} · {meta.classification}
            </Eyebrow>
            <Eyebrow>{meta.cycle}</Eyebrow>
          </div>
        </Reveal>

        <Reveal delayMs={70}>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.65rem] font-medium tracking-[-0.03em] leading-[1.02] text-[#F4F4F0] max-w-5xl">
            HUNTERS{' '}
            <span className="text-zinc-400">Vulnerability Intelligence Report.</span>
          </h1>
        </Reveal>

        <Reveal delayMs={140}>
          <p className="mt-7 max-w-2xl text-base sm:text-lg leading-relaxed text-zinc-400">
            Laporan asesmen keamanan ofensif &amp; pelaporan kerentanan terpadu untuk{' '}
            <span className="text-zinc-200">{meta.clientEntity}</span>. Memetakan seluruh
            celah terverifikasi, risiko aset kritikal, batasan scope, serta bukti eksploitasi
            terkendali dari unit riset <span className="font-mono-code text-zinc-200">GHZR</span>,{' '}
            <span className="font-mono-code text-zinc-200">Vroo</span>, dan{' '}
            <span className="font-mono-code text-zinc-200">Wony</span>.
          </p>
        </Reveal>

        <Reveal delayMs={210}>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            {isAuthenticated && (
              <IslandButton
                variant="primary"
                onClick={onOpenDashboard}
                icon={<HardDrives size={15} weight="light" />}
              >
                Open Hunters Dashboard
              </IslandButton>
            )}
            <IslandButton
              variant={isAuthenticated ? 'secondary' : 'primary'}
              onClick={onInspectFindings}
            >
              Inspect Findings Register
            </IslandButton>
            <IslandButton
              variant="ghost"
              onClick={onExportBrief}
              icon={<Export size={15} weight="light" />}
            >
              Export Brief (.md)
            </IslandButton>
          </div>
        </Reveal>

        {/* Executive Metadata Strip */}
        <Reveal delayMs={280}>
          <BezelCard className="mt-16" innerClassName="p-5 sm:p-7">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              <div className="flex flex-col justify-between gap-2">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  Assessment Window
                </span>
                <p className="text-sm sm:text-base font-medium text-zinc-100">
                  {meta.assessmentWindow}
                </p>
                <span className="font-mono-code text-xs text-zinc-500">
                  Issued {meta.issuedDate}
                </span>
              </div>

              <div className="flex flex-col justify-between gap-2 lg:border-l lg:border-white/[0.06] lg:pl-8">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  Target Surface &amp; Findings
                </span>
                <p className="text-sm sm:text-base font-medium text-zinc-100 tabular-nums">
                  {scopedTargetsCount} Scope Servers · {stats.total} Vulnerabilities
                </p>
                <span className="font-mono-code text-xs text-zinc-500">
                  {meta.framework}
                </span>
              </div>

              <div className="flex flex-col justify-between gap-2 lg:border-l lg:border-white/[0.06] lg:pl-8">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  Active Posture Rating
                </span>
                <div className="flex items-center gap-2">
                  <ShieldWarning
                    size={18}
                    weight="light"
                    className={stats.total === 0 ? 'text-emerald-400' : 'text-rose-400'}
                  />
                  <p className={`text-sm sm:text-base font-semibold tracking-wide ${postureColor}`}>
                    {postureLabel}
                  </p>
                </div>
                <span className="font-mono-code text-xs text-zinc-400 tabular-nums">
                  {stats.openCriticalCount} Open/Active Critical · Avg CVSS {stats.avgCvss}
                </span>
              </div>

              <div className="flex flex-col justify-between gap-2 lg:border-l lg:border-white/[0.06] lg:pl-8">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  Leader &amp; Management Unit
                </span>
                <div className="flex items-center gap-2">
                  <FileText size={18} weight="light" className="text-zinc-300" />
                  <p className="font-mono-code text-sm sm:text-base font-medium text-zinc-100">
                    {meta.leadUnit}
                  </p>
                </div>
                <span className="font-mono-code text-xs text-emerald-400 tabular-nums">
                  Leader: GHZR · Mgmt: Vroo &amp; Wony
                </span>
              </div>
            </div>
          </BezelCard>
        </Reveal>
      </div>
    </section>
  );
}

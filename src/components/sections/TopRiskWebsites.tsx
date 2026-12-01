import { ArrowUpRight, HardDrives, WarningOctagon } from '@phosphor-icons/react';
import type { ComputedTargetRisk } from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { HunterBadge, SeverityBadge } from '../ui/SeverityBadge';
import { Reveal } from '../ui/Reveal';

interface TopRiskWebsitesProps {
  targets: ComputedTargetRisk[];
  onSelectTarget: (domain: string) => void;
  onGoToScope?: () => void;
}

function RiskScoreGauge({ score, tier }: { score: number; tier: ComputedTargetRisk['riskTier'] }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const strokeColor =
    tier === 'EXTREME'
      ? '#E11D48'
      : tier === 'CRITICAL'
        ? '#F97316'
        : tier === 'HIGH'
          ? '#F59E0B'
          : tier === 'ELEVATED'
            ? '#38BDF8'
            : '#10B981';

  return (
    <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="4.5"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-semibold tabular-nums text-white leading-none">
          {score}
        </span>
        <span className="font-mono-code text-[9px] text-zinc-500 mt-0.5">/100</span>
      </div>
    </div>
  );
}

export function TopRiskWebsites({
  targets,
  onSelectTarget,
  onGoToScope,
}: TopRiskWebsitesProps) {
  const [leadTarget, ...otherTargets] = targets;

  return (
    <section id="risk-targets" className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <Eyebrow tone="crimson">02 // CRITICAL ATTACK SURFACE</Eyebrow>
              <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-tight mt-4 text-[#F4F4F0]">
                Top High-Risk Websites
              </h2>
            </div>
            <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
              Peringkat otomatis berdasarkan bobot keparahan terbuka, skor CVSS puncak, serta
              klasifikasi kekritisan server scope. Klik target untuk meninjau seluruh temuannya.
            </p>
          </div>
        </Reveal>

        {!leadTarget ? (
          <Reveal>
            <BezelCard innerClassName="p-10 sm:p-14 text-center">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.08] flex items-center justify-center text-zinc-400 mb-4">
                <HardDrives size={24} weight="light" />
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-medium text-white">
                Belum Ada Peringkat Risiko Website
              </h3>
              <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
                Tambahkan target server melalui panel <strong>GHZR Scope Topology</strong> dan
                kirim laporan dari <strong>Wony</strong> atau <strong>Vroo</strong> untuk melihat
                ranking risiko otomatis.
              </p>
              {onGoToScope && (
                <div className="mt-6">
                  <IslandButton variant="secondary" size="sm" onClick={onGoToScope}>
                    Deploy Target Server in Scope
                  </IslandButton>
                </div>
              )}
            </BezelCard>
          </Reveal>
        ) : (
          <>
            {/* Rank #1 Highlight Target */}
            <Reveal className="mb-6">
              <BezelCard
                interactive
                onClick={() => onSelectTarget(leadTarget.server.domain)}
                innerClassName="p-6 sm:p-9"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5 mb-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 ring-1 ring-rose-500/30 px-3 py-1 font-mono-code text-[11px] font-medium text-rose-300">
                        <WarningOctagon size={14} weight="light" />
                        RANK #01 · {leadTarget.riskTier} RISK
                      </span>
                      <span className="rounded-full bg-white/[0.05] px-3 py-1 font-mono-code text-[11px] text-zinc-300">
                        {leadTarget.server.criticalityTier}
                      </span>
                      <span className="rounded-full bg-white/[0.04] px-3 py-1 font-mono-code text-[11px] text-zinc-400">
                        {leadTarget.server.exposure}
                      </span>
                    </div>

                    <h3 className="font-mono-code text-xl sm:text-3xl font-medium text-white break-all">
                      {leadTarget.server.domain}
                    </h3>
                    <p className="mt-1.5 text-sm text-zinc-400">
                      {leadTarget.server.displayName} — {leadTarget.server.ipOrNode}
                    </p>

                    {leadTarget.topFinding && (
                      <div className="mt-5 rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.07] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-rose-400 block">
                            Primary Threat Vector ({leadTarget.topFinding.id})
                          </span>
                          <p className="text-sm font-medium text-zinc-100 truncate mt-0.5">
                            {leadTarget.topFinding.title}
                          </p>
                        </div>
                        <SeverityBadge severity={leadTarget.topFinding.severity} />
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {leadTarget.server.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-full bg-white/[0.04] ring-1 ring-white/[0.06] px-2.5 py-0.5 font-mono-code text-[11px] text-zinc-400"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-6 pt-6 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/[0.07] lg:pl-8 shrink-0">
                    <div className="flex items-center gap-4">
                      <RiskScoreGauge score={leadTarget.riskScore} tier={leadTarget.riskTier} />
                      <div>
                        <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block">
                          Peak CVSS
                        </span>
                        <span className="font-display text-2xl font-semibold text-rose-300 tabular-nums">
                          {leadTarget.peakCvss}
                        </span>
                        <span className="block font-mono-code text-[11px] text-zinc-400 tabular-nums">
                          {leadTarget.openFindings} open / {leadTarget.totalFindings} total
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2.5">
                      <div className="flex items-center gap-1.5 font-mono-code text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">
                          C:{leadTarget.counts.Critical}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                          H:{leadTarget.counts.High}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">
                          M:{leadTarget.counts.Medium}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-zinc-500/15 text-zinc-300">
                          L:{leadTarget.counts.Low}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {leadTarget.hunters.map((h) => (
                          <HunterBadge key={h} hunter={h} />
                        ))}
                        <span className="ml-1 w-7 h-7 rounded-full bg-white/[0.06] flex items-center justify-center text-zinc-300 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                          <ArrowUpRight size={14} weight="light" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </BezelCard>
            </Reveal>

            {/* Ranks #2+ Asymmetric Two-Column Stack */}
            {otherTargets.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {otherTargets.map((item, idx) => (
                  <Reveal key={item.server.domain} delayMs={idx * 60}>
                    <BezelCard
                      interactive
                      onClick={() => onSelectTarget(item.server.domain)}
                      className="h-full"
                      innerClassName="p-6 flex flex-col justify-between gap-6"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2.5">
                            <span className="font-mono-code text-[11px] text-zinc-400">
                              RANK #{String(idx + 2).padStart(2, '0')}
                            </span>
                            <span className="text-zinc-700">·</span>
                            <span className="font-mono-code text-[11px] text-amber-300">
                              {item.riskTier}
                            </span>
                            <span className="text-zinc-700">·</span>
                            <span className="font-mono-code text-[11px] text-zinc-500">
                              {item.server.criticalityTier}
                            </span>
                          </div>
                          <h3 className="font-mono-code text-base sm:text-lg font-medium text-white break-all">
                            {item.server.domain}
                          </h3>
                          <p className="text-xs text-zinc-400 mt-1">{item.server.displayName}</p>
                        </div>

                        <RiskScoreGauge score={item.riskScore} tier={item.riskTier} />
                      </div>

                      {item.topFinding && (
                        <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] px-4 py-3">
                          <span className="font-mono-code text-[10px] uppercase tracking-[0.16em] text-zinc-500 block">
                            Top Finding · CVSS {item.topFinding.cvssScore}
                          </span>
                          <p className="text-xs sm:text-sm text-zinc-200 line-clamp-1 mt-0.5">
                            {item.topFinding.title}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.06]">
                        <div className="flex items-center gap-1.5 font-mono-code text-[11px] tabular-nums">
                          <span className="px-2 py-0.5 rounded bg-rose-500/12 text-rose-300">
                            C:{item.counts.Critical}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-500/12 text-amber-300">
                            H:{item.counts.High}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-sky-500/12 text-sky-300">
                            M:{item.counts.Medium}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-zinc-500/12 text-zinc-300">
                            L:{item.counts.Low}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {item.hunters.map((h) => (
                            <HunterBadge key={h} hunter={h} />
                          ))}
                          <span className="ml-1 w-7 h-7 rounded-full bg-white/[0.05] flex items-center justify-center text-zinc-400 group-hover:text-white transition-[transform,color] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                            <ArrowUpRight size={14} weight="light" />
                          </span>
                        </div>
                      </div>
                    </BezelCard>
                  </Reveal>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

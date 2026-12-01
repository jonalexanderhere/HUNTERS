import { Crown } from '@phosphor-icons/react';
import type { ComputedHunterStats, HunterId, HunterProfile } from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';

interface HunterTeamSectionProps {
  hunterStats: ComputedHunterStats[];
  activeHunterPulse?: HunterId | null;
  onFilterByHunter: (hunter: HunterId) => void;
}

function OperatorSigil({
  variant,
  accentHex,
}: {
  variant: HunterProfile['emblemVariant'];
  accentHex: string;
}) {
  return (
    <div className="w-14 h-14 rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.1] flex items-center justify-center shrink-0">
      <svg viewBox="0 0 48 48" className="w-9 h-9" fill="none">
        {variant === 'prism' && (
          <>
            <polygon
              points="24,6 42,38 6,38"
              stroke={accentHex}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <line x1="24" y1="6" x2="24" y2="38" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
            <circle cx="24" cy="26" r="3" fill={accentHex} />
          </>
        )}
        {variant === 'lattice' && (
          <>
            <rect
              x="10"
              y="10"
              width="28"
              height="28"
              rx="6"
              stroke={accentHex}
              strokeWidth="1.5"
            />
            <path
              d="M10 24H38M24 10V38"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1.2"
            />
            <circle cx="24" cy="24" r="4" fill={accentHex} />
          </>
        )}
        {variant === 'horizon' && (
          <>
            <circle cx="24" cy="24" r="15" stroke={accentHex} strokeWidth="1.5" />
            <ellipse
              cx="24"
              cy="24"
              rx="15"
              ry="6"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.2"
            />
            <circle cx="24" cy="24" r="2.8" fill={accentHex} />
          </>
        )}
      </svg>
    </div>
  );
}

export function HunterTeamSection({
  hunterStats,
  activeHunterPulse = null,
  onFilterByHunter,
}: HunterTeamSectionProps) {
  return (
    <section id="hunters" className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Sticky Summary Column */}
          <Reveal className="lg:col-span-4 lg:sticky lg:top-28">
            <Eyebrow>06 // OFFENSIVE RESEARCH UNIT</Eyebrow>
            <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-tight mt-4 text-[#F4F4F0]">
              The Hunter Unit
            </h2>
            <p className="mt-4 text-sm text-zinc-400 leading-relaxed">
              Seluruh kerentanan pada laporan ini divalidasi secara manual oleh tim{' '}
              <span className="text-zinc-200 font-medium">HUNTERS by PhoenixCysec</span>{' '}
              dengan struktur <span className="text-rose-300 font-medium">GHZR</span>{' '}
              sebagai <span className="text-zinc-200">Leader</span> serta{' '}
              <span className="text-amber-300 font-medium">Vroo</span> &amp;{' '}
              <span className="text-sky-300 font-medium">Wony</span> sebagai{' '}
              <span className="text-zinc-200">Management</span>.
            </p>

            {/* Contribution Matrix */}
            <BezelCard className="mt-8" innerClassName="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                  Team Contribution Matrix
                </span>
                <span className="font-mono-code text-[10px] text-zinc-500">
                  C · H · M · L
                </span>
              </div>

              <div className="space-y-4">
                {hunterStats.map((h) => (
                  <div key={h.profile.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-mono-code font-medium text-white">
                        {h.profile.callsign}
                      </span>
                      <span className="font-mono-code text-zinc-400 tabular-nums">
                        {h.totalFindings} findings · {h.sharePct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/[0.05] overflow-hidden">
                      <div
                        style={{
                          width: `${Math.max(h.sharePct, 8)}%`,
                          backgroundColor: h.profile.accentHex,
                        }}
                        className="h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between font-mono-code text-[10px] text-zinc-500 tabular-nums">
                      <span>
                        C:{h.counts.Critical} H:{h.counts.High} M:{h.counts.Medium} L:{h.counts.Low}
                      </span>
                      <span>Peak CVSS {h.maxCvss}</span>
                    </div>
                  </div>
                ))}
              </div>
            </BezelCard>
          </Reveal>

          {/* Right Operator Dossiers */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {hunterStats.map((item, idx) => {
              const isPulsing = activeHunterPulse === item.profile.id;
              return (
                <Reveal key={item.profile.id} delayMs={idx * 80}>
                  <BezelCard
                    className={isPulsing ? 'ring-rose-500/40 bg-rose-500/[0.06]' : ''}
                    innerClassName="p-6 sm:p-8 relative overflow-hidden"
                  >
                    {isPulsing && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-rose-500/15 via-transparent to-sky-500/10 animate-highlight-sweep"
                      />
                    )}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                    <div className="flex items-start gap-4">
                      <OperatorSigil
                        variant={item.profile.emblemVariant}
                        accentHex={item.profile.accentHex}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                            {item.profile.callsign}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-code text-[10px] uppercase tracking-wider ${
                              item.profile.positionTier === 'Leader'
                                ? 'bg-rose-500/15 ring-1 ring-rose-500/35 text-rose-300'
                                : 'bg-white/[0.06] ring-1 ring-white/[0.12] text-zinc-200'
                            }`}
                          >
                            {item.profile.positionTier === 'Leader' && (
                              <Crown size={11} weight="light" />
                            )}
                            {item.profile.positionTier}
                          </span>
                          <span className="rounded-full bg-white/[0.05] ring-1 ring-white/[0.08] px-2.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
                            PGP {item.profile.pgpFingerprint}
                          </span>
                        </div>
                        <p className={`text-xs sm:text-sm font-medium mt-0.5 ${item.profile.accentClass}`}>
                          {item.profile.role}
                        </p>
                      </div>
                    </div>

                    <IslandButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onFilterByHunter(item.profile.id)}
                    >
                      View {item.profile.callsign} Findings
                    </IslandButton>
                  </div>

                  <p className="mt-5 text-sm text-zinc-400 leading-relaxed">
                    {item.profile.bio}
                  </p>

                  {/* Signature Discovery */}
                  <div className="mt-5 rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] px-4 py-3">
                    <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-500 block">
                      Signature Discovery
                    </span>
                    <p className="text-xs sm:text-sm text-zinc-200 mt-0.5">
                      {item.profile.signatureHighlight}
                    </p>
                  </div>

                  {/* Metrics + Specialties */}
                  <div className="mt-6 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-1.5">
                      {item.profile.specialties.map((spec) => (
                        <span
                          key={spec}
                          className="rounded-full bg-white/[0.04] ring-1 ring-white/[0.06] px-2.5 py-1 font-mono-code text-[11px] text-zinc-300"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-5 font-mono-code text-xs tabular-nums shrink-0">
                      <div>
                        <span className="text-zinc-500 block text-[10px]">TOTAL</span>
                        <span className="text-white font-semibold">{item.totalFindings}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[10px]">CRIT</span>
                        <span className="text-rose-300 font-semibold">{item.counts.Critical}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[10px]">AVG CVSS</span>
                        <span className="text-zinc-200 font-semibold">{item.avgCvss}</span>
                      </div>
                    </div>
                  </div>
                </BezelCard>
              </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

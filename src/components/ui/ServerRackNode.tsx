import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  ArrowsClockwise,
  Cpu,
  HardDrives,
  Terminal,
  Trash,
} from '@phosphor-icons/react';
import type {
  ActiveServerAttack,
  ComputedTargetRisk,
} from '../../types/report';
import { BezelCard } from './BezelCard';
import { HunterBadge, SeverityBadge } from './SeverityBadge';

interface ServerRackNodeProps {
  targetRisk: ComputedTargetRisk;
  activeAttack: ActiveServerAttack | null;
  canManageScope?: boolean;
  onRemove?: (domain: string) => void;
  onRescan?: (domain: string) => Promise<void>;
  onInspectFinding?: (findingId: string) => void;
  onSelectServer?: (domain: string) => void;
}

export function ServerRackNode({
  targetRisk,
  activeAttack,
  canManageScope = false,
  onRemove,
  onRescan,
  onInspectFinding,
  onSelectServer,
}: ServerRackNodeProps) {
  const { server, counts, totalFindings, riskScore, riskTier, topFinding } = targetRisk;
  const isUnderAttack = activeAttack?.targetDomain === server.domain;

  const fullStreamText = isUnderAttack && activeAttack
    ? `> [${activeAttack.hunter}] ${activeAttack.severity.toUpperCase()} (CVSS ${activeAttack.cvssScore.toFixed(1)}) :: ${activeAttack.title} @ ${activeAttack.endpoint}`
    : '';

  const [typedLen, setTypedLen] = useState(0);
  const [isRescanning, setIsRescanning] = useState(false);

  const handleRescanClick = async () => {
    if (!onRescan || isRescanning) return;
    setIsRescanning(true);
    try {
      await onRescan(server.domain);
    } finally {
      setIsRescanning(false);
    }
  };

  useEffect(() => {
    if (!isUnderAttack || !activeAttack || !fullStreamText) {
      setTypedLen(0);
      return;
    }

    setTypedLen(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 2;
      setTypedLen(Math.min(idx, fullStreamText.length));
      if (idx >= fullStreamText.length) {
        window.clearInterval(timer);
      }
    }, 18);

    return () => window.clearInterval(timer);
  }, [isUnderAttack, activeAttack?.id, fullStreamText]);

  const attackAccentHex =
    activeAttack?.hunter === 'Wony'
      ? '#38BDF8'
      : activeAttack?.hunter === 'Vroo'
        ? '#F59E0B'
        : '#E11D48';

  const hasCriticalAlert = isUnderAttack || counts.Critical > 0;

  return (
    <BezelCard
      className={
        isUnderAttack
          ? 'ring-rose-500/55 bg-rose-500/[0.08] animate-server-impact'
          : ''
      }
      innerClassName="p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-4"
    >
      {/* Sweeping Attack Beam Overlay */}
      {isUnderAttack && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-rose-500/20 to-transparent animate-attack-beam"
        />
      )}

      {/* Top Server Rack Chassis Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <span className="font-mono-code text-[10px] text-zinc-400">
            {server.id}
          </span>
          {/* Hardware Rack Vent Slots */}
          <span className="hidden sm:inline-flex items-center gap-1">
            <span className="w-3 h-1 rounded-full bg-white/[0.08]" />
            <span className="w-3 h-1 rounded-full bg-white/[0.08]" />
            <span className="w-3 h-1 rounded-full bg-white/[0.08]" />
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            PWR
          </span>

          <span
            className={`inline-flex items-center gap-1.5 font-mono-code text-[10px] ${
              hasCriticalAlert ? 'text-rose-300' : 'text-zinc-500'
            }`}
          >
            <span className="relative flex h-2 w-2">
              {isUnderAttack && (
                <span className="animate-radar-pulse absolute inline-flex h-full w-full rounded-full bg-rose-500" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isUnderAttack
                    ? 'bg-rose-500'
                    : counts.Critical > 0
                      ? 'bg-rose-400'
                      : 'bg-zinc-600'
                }`}
              />
            </span>
            {isUnderAttack ? 'ATTACK LIVE' : riskTier}
          </span>

          {canManageScope && onRescan && (
            <button
              type="button"
              onClick={handleRescanClick}
              disabled={isRescanning}
              title={`Auto-detect ulang Tech Stack ${server.domain}`}
              aria-label={`Auto-detect ulang Tech Stack ${server.domain}`}
              className="w-7 h-7 rounded-full bg-sky-500/10 hover:bg-sky-500/20 ring-1 ring-sky-500/25 flex items-center justify-center text-sky-300 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ArrowsClockwise
                size={13}
                weight="light"
                className={isRescanning ? 'animate-spin' : ''}
              />
            </button>
          )}

          {canManageScope && onRemove && (
            <button
              type="button"
              onClick={() => onRemove(server.domain)}
              title={`Hapus server ${server.domain} dari scope`}
              aria-label={`Hapus server ${server.domain} dari scope`}
              className="w-7 h-7 rounded-full bg-white/[0.04] hover:bg-rose-500/20 ring-1 ring-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-rose-200 transition-colors cursor-pointer"
            >
              <Trash size={13} weight="light" />
            </button>
          )}
        </div>
      </div>

      {/* Server Identity & Node Hardware Core */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="relative w-11 h-11 rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.1] flex items-center justify-center shrink-0">
            {isUnderAttack && (
              <span
                style={{ backgroundColor: attackAccentHex }}
                className="animate-radar-pulse absolute inset-0 rounded-2xl opacity-60"
              />
            )}
            <HardDrives
              size={20}
              weight="light"
              className={isUnderAttack ? 'text-rose-300 relative' : 'text-zinc-300 relative'}
            />
          </div>

          <div className="min-w-0">
            <h4 className="font-mono-code text-sm sm:text-base font-medium text-white break-all">
              {server.domain}
            </h4>
            <p className="text-xs text-zinc-400 mt-0.5 truncate">
              {server.displayName} · <span className="font-mono-code text-zinc-500">{server.ipOrNode}</span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-white/[0.04] ring-1 ring-white/[0.07] px-2 py-0.5 font-mono-code text-[10px] text-zinc-300">
                {server.criticalityTier}
              </span>
              <span className="rounded-full bg-white/[0.04] px-2 py-0.5 font-mono-code text-[10px] text-zinc-500">
                {server.environment}
              </span>
              {server.techStack.slice(0, 6).map((tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 ring-1 ring-sky-500/20 px-2 py-0.5 font-mono-code text-[10px] text-sky-200"
                >
                  <Cpu size={10} weight="light" className="text-sky-300 shrink-0" />
                  <span>{tech}</span>
                </span>
              ))}
              {server.techStack.length > 6 && (
                <span className="rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] px-2 py-0.5 font-mono-code text-[10px] text-zinc-400">
                  +{server.techStack.length - 6}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="font-mono-code text-[10px] text-zinc-500 block">RISK</span>
          <span
            className={`font-display text-2xl font-semibold tabular-nums ${
              riskScore >= 60 ? 'text-rose-300' : riskScore > 0 ? 'text-amber-300' : 'text-zinc-400'
            }`}
          >
            {riskScore}
          </span>
        </div>
      </div>

      {/* Real-Time Attack Trajectory & Live Typewriter Output */}
      {isUnderAttack && activeAttack && (
        <div className="relative z-10 rounded-2xl bg-[#050505] ring-1 ring-rose-500/40 p-3.5 space-y-2.5 animate-report-enter">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HunterBadge hunter={activeAttack.hunter} />
              <SeverityBadge severity={activeAttack.severity} />
            </div>
            <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-rose-300">
              LIVE ATTACK VECTOR
            </span>
          </div>

          {/* Animated Signal Packet Line */}
          <div className="flex items-center gap-2 font-mono-code text-[10px] text-zinc-400">
            <span className="text-zinc-200 shrink-0">{activeAttack.hunter}</span>
            <div className="relative flex-1 h-1 rounded-full bg-white/[0.07] overflow-hidden">
              <span
                style={{ backgroundColor: attackAccentHex }}
                className="animate-packet-travel absolute top-0 left-0 h-full w-8 rounded-full"
              />
            </div>
            <span className="text-rose-300 truncate max-w-[140px]">{server.domain}</span>
          </div>

          {/* Real-Time Typed Report Readout */}
          <div className="rounded-xl bg-white/[0.03] ring-1 ring-white/[0.06] px-3 py-2.5 font-mono-code text-[11px] text-emerald-300 leading-relaxed break-all">
            <span>{fullStreamText.slice(0, typedLen)}</span>
            <span className="animate-cursor-blink inline-block w-1.5 h-3.5 bg-emerald-300 align-middle ml-0.5" />
          </div>
        </div>
      )}

      {/* Latest Finding Readout (when idle & findings exist) */}
      {!isUnderAttack && topFinding && (
        <button
          type="button"
          onClick={() => onInspectFinding?.(topFinding.id)}
          className="relative z-10 w-full text-left rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] ring-1 ring-white/[0.06] px-3.5 py-2.5 transition-colors duration-300 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] text-zinc-400">
              <Terminal size={11} weight="light" />
              <span>
                {topFinding.hunter} · {topFinding.id}
              </span>
            </span>
            <SeverityBadge severity={topFinding.severity} />
          </div>
          <p className="text-xs text-zinc-200 truncate">{topFinding.title}</p>
        </button>
      )}

      {/* Bottom Telemetry Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
        <div className="flex items-center gap-1.5 font-mono-code text-[10px] tabular-nums">
          <span className="px-2 py-0.5 rounded bg-rose-500/12 text-rose-300">
            C:{counts.Critical}
          </span>
          <span className="px-2 py-0.5 rounded bg-amber-500/12 text-amber-300">
            H:{counts.High}
          </span>
          <span className="px-2 py-0.5 rounded bg-sky-500/12 text-sky-300">
            M:{counts.Medium}
          </span>
          <span className="px-2 py-0.5 rounded bg-zinc-500/12 text-zinc-300">
            L:{counts.Low}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectServer?.(server.domain)}
          className="inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <span>{totalFindings} Reports</span>
          <ArrowUpRight size={12} weight="light" />
        </button>
      </div>
    </BezelCard>
  );
}

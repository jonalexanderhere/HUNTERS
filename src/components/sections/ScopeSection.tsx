import { useState, type FormEvent } from 'react';
import { Crown, GlobeHemisphereWest, HardDrives, LockKey, Plus, ShieldCheck } from '@phosphor-icons/react';
import type {
  ActiveServerAttack,
  AuthSession,
  ComputedTargetRisk,
  OutOfScopeRule,
  ScopeServer,
} from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';
import { ServerRackNode } from '../ui/ServerRackNode';

interface ScopeSectionProps {
  targetRisks: ComputedTargetRisk[];
  outOfScopeRules: OutOfScopeRule[];
  activeAttack: ActiveServerAttack | null;
  currentUser: AuthSession | null;
  nextServerId: string;
  readOnly?: boolean;
  onAddScopeServer?: (server: ScopeServer) => void;
  onRemoveScopeServer?: (domain: string) => void;
  onInspectFinding: (id: string) => void;
  onSelectTarget: (domain: string) => void;
  onOpenDashboard?: () => void;
}

type ScopeTab = 'servers' | 'roe';

export function ScopeSection({
  targetRisks,
  outOfScopeRules,
  activeAttack,
  currentUser,
  nextServerId,
  readOnly = false,
  onAddScopeServer,
  onRemoveScopeServer,
  onInspectFinding,
  onSelectTarget,
  onOpenDashboard,
}: ScopeSectionProps) {
  const [activeTab, setActiveTab] = useState<ScopeTab>('servers');

  const [domain, setDomain] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [ipOrNode, setIpOrNode] = useState('EDGE-NODE-01');
  const [environment, setEnvironment] = useState<ScopeServer['environment']>('Production');
  const [exposure, setExposure] = useState<ScopeServer['exposure']>('Public Internet');
  const [criticalityTier, setCriticalityTier] =
    useState<ScopeServer['criticalityTier']>('Tier-0 Core');
  const [techInput, setTechInput] = useState('Nginx, API Gateway, TLS 1.3');

  const canManageScope = !readOnly && (!currentUser || currentUser.hunter === 'GHZR');

  const handleAddServer = (e: FormEvent) => {
    e.preventDefault();
    if (!canManageScope || !onAddScopeServer) return;

    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (!cleanDomain) return;

    const newServer: ScopeServer = {
      id: nextServerId,
      domain: cleanDomain,
      displayName: displayName.trim() || cleanDomain,
      ipOrNode: ipOrNode.trim() || 'NODE-01',
      environment,
      exposure,
      criticalityTier,
      techStack: techInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      addedBy: 'GHZR',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onAddScopeServer(newServer);
    setDomain('');
    setDisplayName('');
  };

  return (
    <section id="scope" className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <Eyebrow>03 // SERVER SCOPE TOPOLOGY</Eyebrow>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 ring-1 ring-rose-500/30 px-3 py-1 font-mono-code text-[10px] uppercase tracking-[0.18em] text-rose-300">
                  <Crown size={12} weight="light" />
                  Managed by GHZR (Leader)
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-tight mt-4 text-[#F4F4F0]">
                Target Server Scope Topology
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {readOnly && onOpenDashboard && (
                <IslandButton variant="secondary" size="sm" onClick={onOpenDashboard}>
                  Manage in Hunters Dashboard
                </IslandButton>
              )}

              <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] p-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('servers')}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-[background-color,color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                    activeTab === 'servers'
                      ? 'bg-[#F4F4F0] text-[#050505]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Server Rack ({targetRisks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('roe')}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-[background-color,color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                    activeTab === 'roe'
                      ? 'bg-[#F4F4F0] text-[#050505]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Rules of Engagement
                </button>
              </div>
            </div>
          </div>
        </Reveal>

        {activeTab === 'servers' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {!readOnly && (
              <Reveal className="lg:col-span-4">
                <BezelCard innerClassName="p-6">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <HardDrives size={18} weight="light" className="text-rose-400" />
                      <h3 className="text-sm font-medium text-zinc-100">
                        GHZR Deploy Scope Server
                      </h3>
                    </div>
                    <span className="font-mono-code text-[10px] text-zinc-500">
                      {nextServerId}
                    </span>
                  </div>

                  {!canManageScope ? (
                    <div className="mt-5 rounded-2xl bg-amber-500/10 ring-1 ring-amber-500/25 p-4 text-xs text-amber-200 leading-relaxed">
                      Saat ini login sebagai <strong>{currentUser?.hunter}</strong>. Penambahan
                      dan penghapusan server scope diatur penuh oleh{' '}
                      <strong>GHZR (Leader)</strong>.
                    </div>
                  ) : (
                    <form onSubmit={handleAddServer} className="mt-5 space-y-3.5">
                      <div>
                        <label className="block font-mono-code text-[11px] text-zinc-400 mb-1">
                          Target Domain / Host *
                        </label>
                        <input
                          required
                          type="text"
                          value={domain}
                          onChange={(e) => setDomain(e.target.value)}
                          placeholder="contoh: portal.target.com"
                          className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-3.5 py-2.5 font-mono-code text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:ring-white/[0.25]"
                        />
                      </div>

                      <div>
                        <label className="block font-mono-code text-[11px] text-zinc-400 mb-1">
                          Server Display Name
                        </label>
                        <input
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="contoh: Core Payment Portal"
                          className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:ring-white/[0.25]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-mono-code text-[11px] text-zinc-400 mb-1">
                            IP / Node Tag
                          </label>
                          <input
                            type="text"
                            value={ipOrNode}
                            onChange={(e) => setIpOrNode(e.target.value)}
                            className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-3 py-2 font-mono-code text-xs text-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-mono-code text-[11px] text-zinc-400 mb-1">
                            Criticality
                          </label>
                          <select
                            value={criticalityTier}
                            onChange={(e) =>
                              setCriticalityTier(
                                e.target.value as ScopeServer['criticalityTier']
                              )
                            }
                            className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-3 py-2 text-xs text-white focus:outline-none"
                          >
                            <option value="Tier-0 Core">Tier-0 Core</option>
                            <option value="Tier-1 Revenue">Tier-1 Revenue</option>
                            <option value="Tier-2 Operational">Tier-2 Operational</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-mono-code text-[11px] text-zinc-400 mb-1">
                            Environment
                          </label>
                          <select
                            value={environment}
                            onChange={(e) =>
                              setEnvironment(e.target.value as ScopeServer['environment'])
                            }
                            className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-3 py-2 text-xs text-white focus:outline-none"
                          >
                            <option value="Production">Production</option>
                            <option value="Edge / API">Edge / API</option>
                            <option value="Staging">Staging</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-mono-code text-[11px] text-zinc-400 mb-1">
                            Exposure
                          </label>
                          <select
                            value={exposure}
                            onChange={(e) =>
                              setExposure(e.target.value as ScopeServer['exposure'])
                            }
                            className="w-full rounded-2xl bg-[#0F0F13] ring-1 ring-white/[0.09] px-3 py-2 text-xs text-white focus:outline-none"
                          >
                            <option value="Public Internet">Public Internet</option>
                            <option value="Partner API">Partner API</option>
                            <option value="Authenticated Portal">Authenticated Portal</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block font-mono-code text-[11px] text-zinc-400 mb-1">
                          Tech Stack (comma separated)
                        </label>
                        <input
                          type="text"
                          value={techInput}
                          onChange={(e) => setTechInput(e.target.value)}
                          className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-3.5 py-2 font-mono-code text-xs text-white focus:outline-none"
                        />
                      </div>

                      <div className="pt-2">
                        <IslandButton
                          type="submit"
                          variant="primary"
                          size="sm"
                          className="w-full"
                          icon={<Plus size={14} weight="light" />}
                        >
                          Deploy Server to Scope
                        </IslandButton>
                      </div>
                    </form>
                  )}
                </BezelCard>
              </Reveal>
            )}

            <div className={readOnly ? 'lg:col-span-12' : 'lg:col-span-8'}>
              {targetRisks.length === 0 ? (
                <Reveal delayMs={80}>
                  <BezelCard innerClassName="p-10 sm:p-14 text-center">
                    <div className="mx-auto w-14 h-14 rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.08] flex items-center justify-center text-zinc-400 mb-4">
                      <HardDrives size={24} weight="light" />
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-medium text-white">
                      Belum Ada Target Server di Scope
                    </h3>
                    <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
                      Target server scope dikelola melalui <strong>Hunters Dashboard</strong>{' '}
                      oleh <strong>GHZR</strong>.
                    </p>
                    {readOnly && onOpenDashboard && (
                      <div className="mt-6">
                        <IslandButton
                          variant="primary"
                          size="sm"
                          onClick={onOpenDashboard}
                        >
                          Open Hunters Dashboard
                        </IslandButton>
                      </div>
                    )}
                  </BezelCard>
                </Reveal>
              ) : (
                <div
                  className={`grid grid-cols-1 gap-5 ${
                    readOnly ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-2'
                  }`}
                >
                  {targetRisks.map((tr, idx) => (
                    <Reveal key={tr.server.domain} delayMs={idx * 50}>
                      <ServerRackNode
                        targetRisk={tr}
                        activeAttack={activeAttack}
                        canManageScope={canManageScope}
                        onRemove={onRemoveScopeServer}
                        onInspectFinding={onInspectFinding}
                        onSelectServer={onSelectTarget}
                      />
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Reveal className="lg:col-span-8">
              <BezelCard innerClassName="p-5 sm:p-7 space-y-3">
                {outOfScopeRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="font-mono-code text-[10px] text-zinc-500">
                        {rule.id}
                      </span>
                      <span className="rounded-full bg-rose-500/10 ring-1 ring-rose-500/20 px-2.5 py-0.5 font-mono-code text-[10px] text-rose-300">
                        {rule.category}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-white">{rule.rule}</p>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                      {rule.rationale}
                    </p>
                  </div>
                ))}
              </BezelCard>
            </Reveal>

            <Reveal delayMs={100} className="lg:col-span-4">
              <BezelCard
                className="h-full"
                innerClassName="p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-5">
                    <LockKey size={18} weight="light" className="text-zinc-200" />
                    <h3 className="text-sm font-medium text-zinc-100">
                      Governance &amp; Safety
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-4">
                      <div className="flex items-center gap-2 text-xs font-medium text-zinc-200 mb-1">
                        <GlobeHemisphereWest size={15} weight="light" className="text-sky-400" />
                        <span>GHZR Scope Authority</span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Hanya target server yang dideploy oleh <strong>GHZR</strong> di
                        Hunters Dashboard yang dapat menjadi target pelaporan resmi oleh{' '}
                        <strong>Wony</strong> dan <strong>Vroo</strong>.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06] p-4">
                      <div className="flex items-center gap-2 text-xs font-medium text-zinc-200 mb-1">
                        <ShieldCheck size={15} weight="light" className="text-emerald-400" />
                        <span>Audit Probe Tagging</span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Seluruh request PoC menggunakan header{' '}
                        <code className="font-mono-code text-zinc-200">X-HNT-Probe</code>{' '}
                        dan akun canary resmi untuk memisahkan traffic uji.
                      </p>
                    </div>
                  </div>
                </div>
              </BezelCard>
            </Reveal>
          </div>
        )}
      </div>
    </section>
  );
}

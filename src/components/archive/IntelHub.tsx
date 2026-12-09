import { useEffect, useState } from 'react';
import { Buildings, Certificate, Fire, Target } from '@phosphor-icons/react';
import type {
  BountyDirectoryBundle,
  CsirtIndonesiaBundle,
  CveLibraryBundle,
  ProgramsBundle,
} from '../../types/archive';
import { BezelCard, EyebrowPill, Reveal } from '../ui/VanguardPrimitives';
import { BountySourcesHub } from './BountySourcesHub';
import { CsirtIndonesiaHub } from './CsirtIndonesiaHub';
import { CveLibraryHub } from './CveLibraryHub';
import { ProgramsDirectoryHub } from './ProgramsDirectoryHub';

export type IntelSubTab = 'cves' | 'bounty-sources' | 'csirt-id' | 'programs';

interface IntelHubProps {
  cveBundle: CveLibraryBundle | null;
  bountyDirectory: BountyDirectoryBundle | null;
  csirtBundle: CsirtIndonesiaBundle | null;
  programsBundle: ProgramsBundle | null;
  loading: boolean;
  initialSubTab?: IntelSubTab;
  onOpenReport: (reportId: number) => void;
  onNotify: (msg: string) => void;
}

export function IntelHub({
  cveBundle,
  bountyDirectory,
  csirtBundle,
  programsBundle,
  loading,
  initialSubTab = 'cves',
  onOpenReport,
  onNotify,
}: IntelHubProps) {
  const [subTab, setSubTab] = useState<IntelSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const tabs: { id: IntelSubTab; label: string; count: string; icon: typeof Fire }[] = [
    {
      id: 'cves',
      label: 'CVE KEV',
      count: (cveBundle?.cves.length ?? 1834).toLocaleString('id-ID'),
      icon: Fire,
    },
    {
      id: 'bounty-sources',
      label: 'Bounty',
      count: (bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID'),
      icon: Target,
    },
    {
      id: 'csirt-id',
      label: 'CSIRT ID',
      count: String(csirtBundle?.totalCsirts ?? 279),
      icon: Certificate,
    },
    {
      id: 'programs',
      label: 'Surface',
      count: String(programsBundle?.totalCount ?? 430),
      icon: Buildings,
    },
  ];

  return (
    <section className="min-h-[100dvh] pb-28 space-y-10">
      {/* Vanguard Editorial Header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-12 sm:pt-16 pb-6">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-4 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <EyebrowPill tone="rose" pulse>
                  CVE KEV &amp; EPSS Intelligence
                </EyebrowPill>
                <EyebrowPill tone="emerald">
                  {(bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID')} Bounty ·{' '}
                  {csirtBundle?.totalCsirts ?? 279} CSIRT Indonesia
                </EyebrowPill>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-white leading-[1.06]">
                Intelijen CVE, Dossier Bounty &amp;{' '}
                <span className="text-zinc-400">CSIRT Indonesia.</span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-2xl">
                Pusat intelijen CISA KEV + EPSS, dossier detail program bug bounty global, direktori
                resmi CSIRT Indonesia (email + PGP + sertifikat apresiasi), serta peta attack surface.
              </p>
            </div>

            <BezelCard size="md" className="self-start shrink-0">
              <div className="p-1.5 flex flex-wrap items-center gap-1">
                {tabs.map((t) => {
                  const Icon = t.icon;
                  const active = subTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSubTab(t.id)}
                      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium cursor-pointer active:scale-[0.98] transition-[transform,background-color,color] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                        active
                          ? 'bg-[#F4F4F5] text-[#050505] font-semibold'
                          : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <Icon size={14} weight="light" />
                      <span>{t.label}</span>
                      <span
                        className={`font-mono-code text-[10px] ${
                          active ? 'text-zinc-600' : 'text-zinc-500'
                        }`}
                      >
                        {t.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </BezelCard>
          </div>
        </Reveal>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {subTab === 'cves' ? (
          <CveLibraryHub
            bundle={cveBundle}
            loading={loading}
            embedded
            onNotify={onNotify}
          />
        ) : subTab === 'bounty-sources' ? (
          <BountySourcesHub
            bundle={bountyDirectory}
            loading={loading}
            onNotify={onNotify}
          />
        ) : subTab === 'csirt-id' ? (
          <CsirtIndonesiaHub
            bundle={csirtBundle}
            loading={loading}
            onNotify={onNotify}
          />
        ) : (
          <ProgramsDirectoryHub
            bundle={programsBundle}
            loading={loading}
            embedded
            onOpenReport={onOpenReport}
          />
        )}
      </div>
    </section>
  );
}

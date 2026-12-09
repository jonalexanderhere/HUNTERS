import { useEffect, useState } from 'react';
import { Buildings, Certificate, Fire, Target } from '@phosphor-icons/react';
import type {
  BountyDirectoryBundle,
  CsirtIndonesiaBundle,
  CveLibraryBundle,
  ProgramsBundle,
} from '../../types/archive';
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
      count: (csirtBundle?.totalCsirts ?? 279).toLocaleString('id-ID'),
      icon: Certificate,
    },
    {
      id: 'programs',
      label: 'Surface',
      count: (programsBundle?.totalCount ?? 430).toLocaleString('id-ID'),
      icon: Buildings,
    },
  ];

  return (
    <section className="min-h-[100dvh] pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
        {/* Compact Consistent Header (max-w-6xl, no pushdown!) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white">
              Intelijen CVE, Bounty &amp; CSIRT Indonesia
            </h1>
            <p className="font-mono-code text-xs text-zinc-400">
              CISA KEV + EPSS · Dossier Bug Bounty · Direktori CSIRT Indonesia · Attack Surface
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#101014] p-1 self-start shrink-0">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-zinc-950 font-medium'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon size={13} weight="light" />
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
        </div>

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

import { useEffect, useState } from 'react';
import { Buildings, Fire, Target } from '@phosphor-icons/react';
import type {
  BountyDirectoryBundle,
  CveLibraryBundle,
  ProgramsBundle,
} from '../../types/archive';
import { Eyebrow } from '../ui/Eyebrow';
import { BountySourcesHub } from './BountySourcesHub';
import { CveLibraryHub } from './CveLibraryHub';
import { ProgramsDirectoryHub } from './ProgramsDirectoryHub';

interface IntelHubProps {
  cveBundle: CveLibraryBundle | null;
  bountyDirectory: BountyDirectoryBundle | null;
  programsBundle: ProgramsBundle | null;
  loading: boolean;
  initialSubTab?: 'cves' | 'bounty-sources' | 'programs';
  onOpenReport: (reportId: number) => void;
  onNotify: (msg: string) => void;
}

export function IntelHub({
  cveBundle,
  bountyDirectory,
  programsBundle,
  loading,
  initialSubTab = 'cves',
  onOpenReport,
  onNotify,
}: IntelHubProps) {
  const [subTab, setSubTab] = useState<'cves' | 'bounty-sources' | 'programs'>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <section className="pt-8 pb-20 mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-800/90">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Eyebrow tone="crimson">CVE · Bug Bounty Sources · Attack Surface</Eyebrow>
            <Eyebrow tone="emerald">
              {cveBundle?.cves.length ?? 1800}+ CVE ·{' '}
              {bountyDirectory?.totalPrograms ?? 1158} Sumber Bounty
            </Eyebrow>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
            Intelijen CVE &amp; Direktori Sumber Bug Bounty
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Eksplorasi CVE KEV + skor EPSS &amp; detection check, daftar lengkap sumber program bug
            bounty dari BugBountyDirectory/HackerOne/Bugcrowd/Intigriti/YesWeHack, serta profil
            attack surface program.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-md border border-zinc-800 bg-[#111113] p-0.5 self-start gap-0.5">
          <button
            type="button"
            onClick={() => setSubTab('cves')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              subTab === 'cves'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Fire size={14} weight="light" />
            <span>CVE Intel ({cveBundle?.cves.length ?? 80})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('bounty-sources')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              subTab === 'bounty-sources'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Target size={14} weight="light" />
            <span>Sumber Bug Bounty ({bountyDirectory?.totalPrograms ?? 1158})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('programs')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              subTab === 'programs'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Buildings size={14} weight="light" />
            <span>Attack Surface ({programsBundle?.totalCount ?? 430})</span>
          </button>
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
      ) : (
        <ProgramsDirectoryHub
          bundle={programsBundle}
          loading={loading}
          embedded
          onOpenReport={onOpenReport}
        />
      )}
    </section>
  );
}

import { useEffect, useState } from 'react';
import { Buildings, Fire, Target } from '@phosphor-icons/react';
import type {
  BountyDirectoryBundle,
  CveLibraryBundle,
  ProgramsBundle,
} from '../../types/archive';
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
    <section className="pb-20 space-y-6">
      {/* Modern Hero Banner */}
      <div className="border-b border-white/[0.07] bg-dot-grid hero-horizon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
              <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-0.5 text-rose-300">
                CVE KEV &amp; EPSS
              </span>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-emerald-300">
                {(cveBundle?.cves.length ?? 1834).toLocaleString('id-ID')} CVE ·{' '}
                {(bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID')} Program Bounty
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Intelijen CVE &amp; Direktori Sumber Bug Bounty
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Eksplorasi kerentanan CISA KEV + skor EPSS &amp; detection check, daftar lengkap sumber
              program bug bounty lintas platform (BugBountyDirectory, HackerOne, Bugcrowd, Intigriti,
              YesWeHack), serta profil attack surface.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-xl border border-white/[0.09] bg-[#0C0C0F]/90 p-1 self-start gap-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <button
              type="button"
              onClick={() => setSubTab('cves')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                subTab === 'cves'
                  ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Fire size={14} weight="light" />
              <span>CVE Intel ({(cveBundle?.cves.length ?? 1834).toLocaleString('id-ID')})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('bounty-sources')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                subTab === 'bounty-sources'
                  ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Target size={14} weight="light" />
              <span>
                Sumber Bounty ({(bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID')})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('programs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                subTab === 'programs'
                  ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Buildings size={14} weight="light" />
              <span>Attack Surface ({programsBundle?.totalCount ?? 430})</span>
            </button>
          </div>
        </div>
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

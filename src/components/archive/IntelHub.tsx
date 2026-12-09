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
                {(bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID')} Bounty ·{' '}
                {csirtBundle?.totalCsirts ?? 279} CSIRT Indonesia
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Intelijen CVE, Sumber Bounty &amp; CSIRT Indonesia
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Pusat intelijen CISA KEV + EPSS, dossier detail program bug bounty global, direktori
              resmi CSIRT Indonesia (email + PGP + sertifikat apresiasi), serta peta attack surface.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-xl border border-white/[0.09] bg-[#0C0C0F]/90 p-1 self-start gap-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <button
              type="button"
              onClick={() => setSubTab('cves')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                subTab === 'cves'
                  ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Fire size={14} weight="light" />
              <span>CVE ({(cveBundle?.cves.length ?? 1834).toLocaleString('id-ID')})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('bounty-sources')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                subTab === 'bounty-sources'
                  ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Target size={14} weight="light" />
              <span>
                Bounty ({(bountyDirectory?.totalPrograms ?? 1158).toLocaleString('id-ID')})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('csirt-id')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                subTab === 'csirt-id'
                  ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Certificate size={14} weight="light" />
              <span>CSIRT ID ({csirtBundle?.totalCsirts ?? 279})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('programs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                subTab === 'programs'
                  ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Buildings size={14} weight="light" />
              <span>Surface ({programsBundle?.totalCount ?? 430})</span>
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

import { useState } from 'react';
import { Buildings, Fire } from '@phosphor-icons/react';
import type { CveLibraryBundle, ProgramsBundle } from '../../types/archive';
import { Eyebrow } from '../ui/Eyebrow';
import { CveLibraryHub } from './CveLibraryHub';
import { ProgramsDirectoryHub } from './ProgramsDirectoryHub';

interface IntelHubProps {
  cveBundle: CveLibraryBundle | null;
  programsBundle: ProgramsBundle | null;
  loading: boolean;
  initialSubTab?: 'cves' | 'programs';
  onOpenReport: (reportId: number) => void;
  onNotify: (msg: string) => void;
}

export function IntelHub({
  cveBundle,
  programsBundle,
  loading,
  initialSubTab = 'cves',
  onOpenReport,
  onNotify,
}: IntelHubProps) {
  const [subTab, setSubTab] = useState<'cves' | 'programs'>(initialSubTab);

  return (
    <section className="pt-28 pb-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Eyebrow tone="crimson">CVE &amp; ATTACK SURFACE INTEL</Eyebrow>
            <Eyebrow tone="emerald">
              KEV CHECKS · {programsBundle?.totalCount ?? 430} PROGRAMS
            </Eyebrow>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-metallic">
            Intelijen CVE &amp; Direktori Program
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            Eksplorasi kerentanan CVE aktif beserta request verifikasinya atau telusuri
            profil 430 program bug bounty lengkap dengan sampel subdomain.
          </p>
        </div>

        <div className="inline-flex rounded-full bg-white/[0.04] ring-1 ring-white/[0.1] p-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab('cves')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
              subTab === 'cves'
                ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Fire size={14} weight="light" />
            <span>CVE Detection Checks</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('programs')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
              subTab === 'programs'
                ? 'bg-[#F4F4F0] text-[#050505] font-semibold'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Buildings size={14} weight="light" />
            <span>{programsBundle?.totalCount ?? 430} Programs</span>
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

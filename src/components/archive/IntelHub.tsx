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
    <section className="pt-8 pb-20 mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-800/90">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Eyebrow tone="crimson">CVE &amp; Attack Surface Intel</Eyebrow>
            <Eyebrow tone="emerald">
              KEV Checks · {programsBundle?.totalCount ?? 430} Programs
            </Eyebrow>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
            Intelijen CVE &amp; Direktori Program
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Eksplorasi kerentanan CVE aktif beserta request verifikasinya atau telusuri
            profil 430 program bug bounty lengkap dengan sampel subdomain.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-zinc-800 bg-[#111113] p-0.5 self-start">
          <button
            type="button"
            onClick={() => setSubTab('cves')}
            className={`inline-flex items-center gap-2 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              subTab === 'cves'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Fire size={14} weight="light" />
            <span>CVE Detection Checks</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('programs')}
            className={`inline-flex items-center gap-2 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              subTab === 'programs'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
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

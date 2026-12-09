import { ArrowUp, DownloadSimple, GithubLogo, MagnifyingGlass } from '@phosphor-icons/react';
import { GITHUB_REPO_URL } from '../../lib/archiveApi';
import type { ArchiveCatalog, VaultManifest } from '../../types/archive';

interface ArchiveFooterProps {
  catalog: ArchiveCatalog | null;
  manifest?: VaultManifest | null;
  onOpenSearch: () => void;
  onOpenCreator?: () => void;
}

export function ArchiveFooter({
  catalog,
  manifest,
  onOpenSearch,
  onOpenCreator,
}: ArchiveFooterProps) {
  const totalCount = manifest?.totalWriteups ?? 25318;

  return (
    <footer className="relative z-10 px-4 sm:px-6 pt-16 pb-12">
      <div className="mx-auto max-w-7xl bezel-shell">
        <div className="bezel-core px-6 sm:px-10 py-8 sm:py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 font-mono-code text-xs text-zinc-300">
              <span className="font-semibold text-white tracking-[0.16em]">HUNTERS // ARCHIVE</span>
              <span className="text-zinc-700">·</span>
              <span>{totalCount.toLocaleString('id-ID')} write-ups unik</span>
              <span className="text-zinc-700">·</span>
              <span>{catalog?.topicCount ?? 64} modul payloads</span>
              <span className="text-zinc-700">·</span>
              <span className="text-emerald-400">0 duplikat</span>
            </div>
            <p className="text-xs text-zinc-500 max-w-2xl leading-relaxed">
              Agregasi riset keamanan publik (LampungCySec, Medium 2026, HexBrain, CTF Write-Ups,
              Berita Breach Live, CSIRT Indonesia, BugBountyDirectory, CISA KEV &amp; Research Labs).
              Dirancang &amp; dibangun oleh{' '}
              {onOpenCreator ? (
                <button
                  type="button"
                  onClick={onOpenCreator}
                  className="text-zinc-200 hover:text-emerald-300 underline underline-offset-4 decoration-white/20 cursor-pointer font-medium transition-colors"
                >
                  Naura Ghifari Azhar
                </button>
              ) : (
                <strong className="text-zinc-200">Naura Ghifari Azhar</strong>
              )}
              .
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] hover:bg-white/[0.11] ring-1 ring-white/[0.1] px-4 py-2 text-xs text-zinc-100 transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
            >
              <GithubLogo size={14} weight="light" />
              <span>GitHub</span>
            </a>
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] ring-1 ring-white/[0.08] px-4 py-2 text-xs text-zinc-300 hover:text-white transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
            >
              <MagnifyingGlass size={13} weight="light" />
              <span>Cari</span>
            </button>
            <a
              href="/archive/archive-export.csv"
              download="hunters-writeup-archive.csv"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] ring-1 ring-white/[0.08] px-4 py-2 text-xs text-zinc-300 hover:text-white transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
            >
              <DownloadSimple size={13} weight="light" />
              <span>Export CSV</span>
            </a>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center justify-center rounded-full bg-white/[0.05] hover:bg-white/[0.12] ring-1 ring-white/[0.1] w-9 h-9 text-zinc-200 transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer"
              title="Kembali ke atas"
            >
              <ArrowUp size={14} weight="light" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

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
    <footer className="relative z-10 border-t border-white/[0.07] bg-[#09090B] py-10 mt-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs text-zinc-400">
            <span className="font-semibold text-white">HUNTERS</span>
            <span className="text-zinc-700">·</span>
            <span>{totalCount.toLocaleString('id-ID')} write-ups</span>
            <span className="text-zinc-700">·</span>
            <span>{catalog?.topicCount ?? 64} modul payloads</span>
          </div>
          <p className="text-xs text-zinc-500">
            Dibuat oleh{' '}
            {onOpenCreator ? (
              <button
                type="button"
                onClick={onOpenCreator}
                className="text-zinc-300 hover:text-white underline underline-offset-4 decoration-white/20 cursor-pointer"
              >
                Naura Ghifari Azhar
              </button>
            ) : (
              <span className="text-zinc-300">Naura Ghifari Azhar</span>
            )}
            .
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101014] hover:border-white/[0.16] px-3 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors"
          >
            <GithubLogo size={13} weight="light" />
            <span>GitHub</span>
          </a>
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101014] hover:border-white/[0.16] px-3 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <MagnifyingGlass size={13} weight="light" />
            <span>Cari</span>
          </button>
          <a
            href="/archive/archive-export.csv"
            download="hunters-writeup-archive.csv"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101014] hover:border-white/[0.16] px-3 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors"
          >
            <DownloadSimple size={13} weight="light" />
            <span>CSV</span>
          </a>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#101014] hover:border-white/[0.16] w-8 h-8 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            title="Kembali ke atas"
          >
            <ArrowUp size={13} weight="light" />
          </button>
        </div>
      </div>
    </footer>
  );
}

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
  const totalCount = manifest?.totalWriteups ?? 24500;

  return (
    <footer className="border-t border-white/[0.07] bg-[#070709] py-10 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs text-zinc-300">
            <span className="font-semibold text-white tracking-wider">HUNTERS // ARCHIVE</span>
            <span className="text-zinc-700">·</span>
            <span>{totalCount.toLocaleString('id-ID')} write-ups unik</span>
            <span className="text-zinc-700">·</span>
            <span>{catalog?.topicCount ?? 64} modul payloads</span>
            <span className="text-zinc-700">·</span>
            <span className="text-emerald-400">0 duplikat</span>
          </div>
          <p className="text-xs text-zinc-500 max-w-2xl leading-relaxed">
            Agregasi riset keamanan publik (LampungCySec, HexBrain, CTF Write-Ups, BugBountyDirectory,
            CISA KEV, PentesterLand, HackerOne &amp; Research Labs). Dirancang &amp; dibangun oleh{' '}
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] px-3 py-1.5 text-xs text-zinc-200 transition-colors"
          >
            <GithubLogo size={14} weight="light" />
            <span>GitHub</span>
          </a>
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] px-3 py-1.5 text-xs text-zinc-300 transition-colors cursor-pointer"
          >
            <MagnifyingGlass size={13} weight="light" />
            <span>Cari</span>
          </button>
          <a
            href="/archive/archive-export.csv"
            download="hunters-writeup-archive.csv"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] px-3 py-1.5 text-xs text-zinc-300 transition-colors"
          >
            <DownloadSimple size={13} weight="light" />
            <span>Export CSV</span>
          </a>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] w-8 h-8 text-zinc-300 transition-colors cursor-pointer"
            title="Kembali ke atas"
          >
            <ArrowUp size={13} weight="light" />
          </button>
        </div>
      </div>
    </footer>
  );
}

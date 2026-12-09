import { ArrowUp, DownloadSimple, MagnifyingGlass } from '@phosphor-icons/react';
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
  const totalCount = manifest?.totalWriteups ?? 22636;

  return (
    <footer className="border-t border-zinc-800/80 py-8 mt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs text-zinc-300">
            <span className="font-semibold text-zinc-100">HUNTERS // WRITE-UP ARCHIVE</span>
            <span className="text-zinc-600">·</span>
            <span>{totalCount.toLocaleString('id-ID')} write-ups</span>
            <span className="text-zinc-600">·</span>
            <span>{catalog?.topicCount ?? 64} modul payloads</span>
          </div>
          <p className="text-xs text-zinc-500 max-w-2xl">
            Agregasi dokumentasi riset keamanan publik (LampungCySec, HexBrain, CTF Write-Ups,
            BugBountyDirectory, CISA KEV, PentesterLand, HackerOne &amp; Research Labs). Dibuat oleh{' '}
            {onOpenCreator ? (
              <button
                type="button"
                onClick={onOpenCreator}
                className="text-zinc-200 hover:text-white underline underline-offset-2 cursor-pointer font-medium"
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
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300 transition-colors cursor-pointer"
          >
            <MagnifyingGlass size={13} weight="light" />
            <span>Cari</span>
          </button>
          <a
            href="/archive/archive-export.csv"
            download="hunters-writeup-archive.csv"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300 transition-colors"
          >
            <DownloadSimple size={13} weight="light" />
            <span>Export CSV</span>
          </a>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 w-8 h-8 text-zinc-300 transition-colors cursor-pointer"
            title="Kembali ke atas"
          >
            <ArrowUp size={13} weight="light" />
          </button>
        </div>
      </div>
    </footer>
  );
}

import { ArrowUp, DownloadSimple, MagnifyingGlass } from '@phosphor-icons/react';
import type { ArchiveCatalog } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';

interface ArchiveFooterProps {
  catalog: ArchiveCatalog | null;
  onOpenSearch: () => void;
}

export function ArchiveFooter({ catalog, onOpenSearch }: ArchiveFooterProps) {
  return (
    <footer className="pb-14 pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <BezelCard innerClassName="p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <img
                  src="/logo-h-monogram.png"
                  alt="HUNTERS H Monogram"
                  className="h-7 w-7 object-contain brightness-125 saturate-115"
                />
                <img
                  src="/logo-hunters.webp"
                  alt="HUNTERS by PhoenixCysec"
                  className="h-8 w-auto object-contain brightness-150 saturate-125 mix-blend-lighten"
                />
                <span className="h-4 w-px bg-white/10" />
                <span className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-zinc-400">
                  WRITE-UP ARCHIVE PORTAL
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/25 px-2.5 py-0.5 font-mono-code text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {catalog?.topicCount ?? 64} MODUL AKTIF
                </span>
              </div>
              <p className="mt-2.5 text-xs text-zinc-500 max-w-2xl leading-relaxed">
                {catalog?.licenseNote ||
                  'Koleksi referensi dokumentasi teknis berlisensi MIT (atribusi sumber: HexBrain Archive & PayloadsAllTheThings).'}{' '}
                {catalog?.usageNote ||
                  'Gunakan materi dokumentasi ini semata-mata untuk edukasi, riset defensif, dan pengujian resmi yang diizinkan.'}
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenSearch}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                <MagnifyingGlass size={14} />
                <span>Cari Write-Up</span>
              </button>
              <a
                href="/archive/archive-export.csv"
                download="hunters-writeup-archive.csv"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 text-xs text-zinc-200 transition-colors"
              >
                <DownloadSimple size={14} />
                <span>Export CSV</span>
              </a>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
                title="Kembali ke atas"
              >
                <ArrowUp size={14} />
              </button>
            </div>
          </div>
        </BezelCard>
      </div>
    </footer>
  );
}

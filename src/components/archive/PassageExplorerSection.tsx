import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Code,
  FunnelSimple,
  LinkSimple,
  MagnifyingGlass,
  Table,
} from '@phosphor-icons/react';
import type { ArchiveCategory, ArchiveSearchEntry } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';

interface PassageExplorerSectionProps {
  entries: ArchiveSearchEntry[];
  loading: boolean;
  selectedCategory: ArchiveCategory;
  globalQuery: string;
  onOpenPassage: (topicSlug: string, passageNumber: number) => void;
}

export function PassageExplorerSection({
  entries,
  loading,
  selectedCategory,
  globalQuery,
  onOpenPassage,
}: PassageExplorerSectionProps) {
  const [localQuery, setLocalQuery] = useState('');
  const [onlyWithCode, setOnlyWithCode] = useState(false);
  const [onlyWithTable, setOnlyWithTable] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(60);

  const combinedQuery = (localQuery.trim() || globalQuery.trim()).toLowerCase();

  const filtered = useMemo(() => {
    return entries.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (onlyWithCode && item.codeCount === 0) return false;
      if (onlyWithTable && item.tableCount === 0) return false;
      if (!combinedQuery) return true;
      const hay = `${item.topic} ${item.title} ${item.preview} ${item.codePreview} ${item.category}`.toLowerCase();
      return hay.includes(combinedQuery);
    });
  }, [entries, selectedCategory, onlyWithCode, onlyWithTable, combinedQuery]);

  const shown = filtered.slice(0, visibleLimit);

  return (
    <section id="passages" className="py-24 sm:py-28 border-t border-white/[0.05]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <Eyebrow tone="emerald" className="mb-3">
              02 // INDEKS LENGKAP SELURUH BAB WRITE-UP
            </Eyebrow>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F4F4F0]">
              Eksplorasi {entries.length ? entries.length.toLocaleString('id-ID') : '1.123'} Bab Write-Up
            </h2>
            <p className="mt-2 text-sm sm:text-base text-zinc-400 max-w-2xl">
              Telusuri seluruh sub-bab teknis lintas 64 modul, cari berdasarkan isi pembahasan
              maupun isi snippet kode, dan buka bab mana pun secara langsung.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono-code text-xs text-zinc-500 mr-1">
              <FunnelSimple size={14} />
              Filter:
            </span>
            <button
              type="button"
              onClick={() => {
                setOnlyWithCode((v) => !v);
                setVisibleLimit(60);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono-code text-xs transition-colors cursor-pointer ${
                onlyWithCode
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                  : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-200'
              }`}
            >
              <Code size={14} />
              <span>Dengan Kode</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyWithTable((v) => !v);
                setVisibleLimit(60);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono-code text-xs transition-colors cursor-pointer ${
                onlyWithTable
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40'
                  : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-200'
              }`}
            >
              <Table size={14} />
              <span>Dengan Tabel</span>
            </button>
          </div>
        </div>

        <BezelCard innerClassName="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-white/[0.06]">
            <div className="relative flex-1">
              <MagnifyingGlass
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={localQuery}
                onChange={(e) => {
                  setLocalQuery(e.target.value);
                  setVisibleLimit(60);
                }}
                placeholder="Cari judul bab, isi penjelasan, perintah, endpoint, atau parameter..."
                className="w-full rounded-xl bg-white/[0.03] ring-1 ring-white/[0.08] focus:ring-rose-500/40 pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="font-mono-code text-xs text-zinc-400">
                Menampilkan{' '}
                <span className="text-zinc-100 font-semibold">
                  {shown.length.toLocaleString('id-ID')}
                </span>{' '}
                dari{' '}
                <span className="text-zinc-100 font-semibold">
                  {filtered.length.toLocaleString('id-ID')}
                </span>{' '}
                WU
              </div>
              {filtered.length > visibleLimit && (
                <button
                  type="button"
                  onClick={() => setVisibleLimit(filtered.length)}
                  className="rounded-full bg-rose-500/15 hover:bg-rose-500/25 ring-1 ring-rose-500/35 px-3 py-1 font-mono-code text-[11px] text-rose-200 transition-colors cursor-pointer"
                >
                  Tampilkan Semua
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="py-14 text-center font-mono-code text-xs text-zinc-400">
              Memuat indeks 1.123 write-up...
            </div>
          ) : shown.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-sm text-zinc-300">Tidak ditemukan bab write-up yang sesuai.</p>
              <button
                type="button"
                onClick={() => {
                  setLocalQuery('');
                  setOnlyWithCode(false);
                  setOnlyWithTable(false);
                }}
                className="mt-3 rounded-full bg-white/[0.07] hover:bg-white/[0.12] px-4 py-1.5 font-mono-code text-xs text-zinc-200 cursor-pointer"
              >
                Reset Filter Indeks
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {shown.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpenPassage(entry.topicSlug, entry.passageNumber)}
                  className="w-full py-4 px-2 sm:px-3 hover:bg-white/[0.03] rounded-xl transition-colors text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="rounded-md bg-rose-500/12 text-rose-300 ring-1 ring-rose-500/25 px-2 py-0.5 font-mono-code text-[10px]">
                        {entry.topic}
                      </span>
                      <span className="font-mono-code text-[11px] text-zinc-500">
                        Bab #{String(entry.passageNumber).padStart(2, '0')}
                      </span>
                      {entry.codeCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 text-emerald-300 px-1.5 py-0.5 font-mono-code text-[10px]">
                          <Code size={11} />
                          {entry.codeCount} kode
                        </span>
                      )}
                      {entry.tableCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 text-amber-300 px-1.5 py-0.5 font-mono-code text-[10px]">
                          <Table size={11} />
                          {entry.tableCount} tabel
                        </span>
                      )}
                      {entry.refCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.05] text-zinc-400 px-1.5 py-0.5 font-mono-code text-[10px]">
                          <LinkSimple size={11} />
                          {entry.refCount} ref
                        </span>
                      )}
                    </div>

                    <h3 className="font-medium text-sm sm:text-base text-zinc-100 group-hover:text-rose-300 transition-colors truncate">
                      {entry.title}
                    </h3>

                    {entry.preview && (
                      <p className="mt-1 text-xs text-zinc-400 line-clamp-1">
                        {entry.preview}
                      </p>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 font-mono-code text-xs text-zinc-400 group-hover:text-white shrink-0">
                    <span>Buka Bab</span>
                    <ArrowUpRight size={14} />
                  </span>
                </button>
              ))}
            </div>
          )}

          {filtered.length > visibleLimit && (
            <div className="pt-5 mt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 60)}
                className="rounded-full bg-white/[0.07] hover:bg-white/[0.13] ring-1 ring-white/[0.12] px-6 py-2.5 text-xs font-medium text-zinc-100 transition-colors cursor-pointer"
              >
                Muat +60 Bab Lagi ({filtered.length - visibleLimit} tersisa)
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filtered.length)}
                className="rounded-full bg-[#F4F4F0] hover:bg-white text-[#050505] px-6 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
              >
                Tampilkan Semua ({filtered.length.toLocaleString('id-ID')} Bab)
              </button>
            </div>
          )}
        </BezelCard>
      </div>
    </section>
  );
}

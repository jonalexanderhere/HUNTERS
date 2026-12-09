import { ArrowUpRight, BookmarkSimple, Trash, X } from '@phosphor-icons/react';
import type { SavedBookmark } from '../../types/archive';

interface BookmarksDrawerProps {
  open: boolean;
  bookmarks: SavedBookmark[];
  onClose: () => void;
  onOpenBookmark: (bm: SavedBookmark) => void;
  onRemoveBookmark: (id: string) => void;
  onClearAll: () => void;
}

export function BookmarksDrawer({
  open,
  bookmarks,
  onClose,
  onOpenBookmark,
  onRemoveBookmark,
  onClearAll,
}: BookmarksDrawerProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daftar Write-Up Tersimpan"
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#0B0B0F] ring-1 ring-white/[0.12] flex flex-col justify-between shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <BookmarkSimple size={18} weight="fill" className="text-rose-400" />
            <h2 className="font-display text-lg font-medium text-zinc-100">
              Write-Up Tersimpan ({bookmarks.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {bookmarks.length === 0 ? (
            <div className="py-20 text-center px-4">
              <BookmarkSimple size={32} className="mx-auto text-zinc-600 mb-3" />
              <p className="text-sm font-medium text-zinc-300">Belum ada write-up tersimpan</p>
              <p className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
                Klik ikon bookmark pada modul payload, bab write-up, atau laporan bug bounty
                mana pun untuk menyimpannya di browser Anda.
              </p>
            </div>
          ) : (
            bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08] p-3.5 flex items-start justify-between gap-3 hover:bg-white/[0.05] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    onOpenBookmark(bm);
                    onClose();
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer group"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="rounded bg-rose-500/15 text-rose-300 px-2 py-0.5 font-mono-code text-[10px]">
                      {bm.topic}
                    </span>
                    {bm.passageNumber && (
                      <span className="font-mono-code text-[10px] text-zinc-500">
                        Bab #{bm.passageNumber}
                      </span>
                    )}
                    {bm.reportId && (
                      <span className="font-mono-code text-[10px] text-amber-300">
                        Report #{bm.reportId}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-zinc-100 group-hover:text-rose-300 transition-colors truncate">
                    {bm.title}
                  </p>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenBookmark(bm);
                      onClose();
                    }}
                    className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-zinc-300 cursor-pointer"
                    title="Buka"
                  >
                    <ArrowUpRight size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.id)}
                    className="w-7 h-7 rounded-full bg-white/[0.04] hover:bg-rose-500/20 flex items-center justify-center text-zinc-400 hover:text-rose-300 cursor-pointer"
                    title="Hapus"
                  >
                    <Trash size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {bookmarks.length > 0 && (
          <div className="p-4 border-t border-white/[0.08] flex items-center justify-between">
            <span className="font-mono-code text-[11px] text-zinc-500">
              Tersimpan di LocalStorage
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-full bg-rose-500/15 hover:bg-rose-500/25 ring-1 ring-rose-500/30 px-3.5 py-1.5 font-mono-code text-xs text-rose-200 cursor-pointer"
            >
              Bersihkan Semua
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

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
        className="w-full max-w-md h-full bg-[#0C0C0E] border-l border-zinc-800 flex flex-col justify-between shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <BookmarkSimple size={16} weight="fill" className="text-zinc-200" />
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Write-Up Tersimpan ({bookmarks.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={14} weight="light" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {bookmarks.length === 0 ? (
            <div className="py-20 text-center px-4">
              <BookmarkSimple size={28} weight="light" className="mx-auto text-zinc-600 mb-3" />
              <p className="text-sm font-medium text-zinc-300">Belum ada write-up tersimpan</p>
              <p className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
                Klik tombol bookmark pada artikel write-up, modul payload, atau laporan bug
                bounty mana pun untuk menyimpannya di browser Anda.
              </p>
            </div>
          ) : (
            bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="rounded-md border border-zinc-800 bg-[#111113] p-3 flex items-start justify-between gap-3 hover:border-zinc-700 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    onOpenBookmark(bm);
                    onClose();
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer group"
                >
                  <div className="flex items-center gap-2 mb-1 font-mono-code text-[10px]">
                    <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-zinc-300">
                      {bm.topic}
                    </span>
                    {bm.passageNumber && (
                      <span className="text-zinc-500">Bab #{bm.passageNumber}</span>
                    )}
                    {bm.reportId && (
                      <span className="text-zinc-500">Report #{bm.reportId}</span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-zinc-100 group-hover:underline truncate">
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
                    className="w-7 h-7 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 flex items-center justify-center text-zinc-300 cursor-pointer"
                    title="Buka"
                  >
                    <ArrowUpRight size={13} weight="light" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.id)}
                    className="w-7 h-7 rounded border border-zinc-800 bg-zinc-900 hover:bg-rose-500/20 flex items-center justify-center text-zinc-400 hover:text-rose-300 cursor-pointer"
                    title="Hapus"
                  >
                    <Trash size={13} weight="light" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {bookmarks.length > 0 && (
          <div className="p-4 border-t border-zinc-800 flex items-center justify-between">
            <span className="font-mono-code text-[11px] text-zinc-500">
              Tersimpan di LocalStorage
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-md border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1 font-mono-code text-xs text-rose-200 cursor-pointer"
            >
              Bersihkan Semua
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

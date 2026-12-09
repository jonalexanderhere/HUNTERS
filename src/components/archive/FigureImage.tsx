import { useEffect, useState } from 'react';
import { ArrowSquareOut, MagnifyingGlassPlus, X } from '@phosphor-icons/react';

interface FigureImageProps {
  src: string;
  alt?: string;
  caption?: string;
}

export function FigureImage({ src, alt = '', caption = '' }: FigureImageProps) {
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomed(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed]);

  if (!src || failed) return null;

  const displayCaption = caption || (alt && alt.length > 3 ? alt : '');

  return (
    <>
      <figure className="my-5 rounded-lg border border-zinc-800 bg-[#0C0C0E] overflow-hidden group">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="relative block w-full text-left cursor-zoom-in focus:outline-none"
          title="Klik untuk memperbesar gambar"
        >
          <img
            src={src}
            alt={alt || 'Write-up screenshot'}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full max-h-[520px] object-contain bg-[#060608] transition-opacity duration-200 group-hover:opacity-95"
          />
          <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-zinc-700/80 bg-zinc-950/85 px-2 py-1 font-mono-code text-[10px] text-zinc-200 opacity-0 group-hover:opacity-100 transition-opacity">
            <MagnifyingGlassPlus size={12} weight="light" />
            <span>Perbesar</span>
          </span>
        </button>
        {displayCaption && (
          <figcaption className="px-3.5 py-2 border-t border-zinc-800/80 font-mono-code text-[11px] text-zinc-400 leading-relaxed">
            {displayCaption}
          </figcaption>
        )}
      </figure>

      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Gambar Write-Up"
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 backdrop-blur-sm p-4 sm:p-8"
        >
          <div
            className="w-full max-w-6xl flex items-center justify-between gap-3 pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-mono-code text-xs text-zinc-300 truncate">
              {displayCaption || alt || 'PoC Screenshot'}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={src}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 font-mono-code text-[11px] text-zinc-200"
              >
                <span>Buka Asli</span>
                <ArrowSquareOut size={12} />
              </a>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1.5 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
              >
                <X size={13} />
                <span>ESC</span>
              </button>
            </div>
          </div>

          <img
            src={src}
            alt={alt || 'Write-up screenshot fullscreen'}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full object-contain rounded-lg border border-zinc-800 bg-[#060608] shadow-2xl"
          />
        </div>
      )}
    </>
  );
}

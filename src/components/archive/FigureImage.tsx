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
      <figure className="my-7 rounded-xl border border-white/[0.08] bg-[#0D0D11] overflow-hidden group">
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
            className="w-full max-h-[540px] object-contain bg-[#060608] transition-opacity duration-200 group-hover:opacity-95"
          />
          <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg border border-white/[0.14] bg-[#09090B]/85 px-2.5 py-1 font-mono-code text-[10px] text-zinc-200 opacity-0 group-hover:opacity-100 transition-opacity">
            <MagnifyingGlassPlus size={12} weight="light" />
            <span>Perbesar</span>
          </span>
        </button>
        {displayCaption && (
          <figcaption className="px-4 py-2.5 border-t border-white/[0.06] text-xs text-zinc-400 leading-relaxed">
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
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050505]/94 backdrop-blur-md p-4 sm:p-8"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#101014] hover:bg-[#17171D] px-3 py-1.5 font-mono-code text-[11px] text-zinc-200"
              >
                <span>Buka Asli</span>
                <ArrowSquareOut size={12} weight="light" />
              </a>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#101014] hover:bg-[#17171D] px-2.5 py-1.5 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
              >
                <X size={13} weight="light" />
                <span>ESC</span>
              </button>
            </div>
          </div>

          <img
            src={src}
            alt={alt || 'Write-up screenshot fullscreen'}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full object-contain rounded-xl border border-white/[0.1] bg-[#060608]"
          />
        </div>
      )}
    </>
  );
}

import { Fragment, useState } from 'react';
import { Check, Code, Copy } from '@phosphor-icons/react';
import type { ArchiveContentBlock, InlineNode } from '../../types/archive';
import { FigureImage } from './FigureImage';

export function CopyActionPill({
  content,
  label = 'Salin',
  onCopied,
}: {
  content: string;
  label?: string;
  onCopied?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono-code text-[11px] border transition-colors cursor-pointer ${
        copied
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-zinc-100 border-zinc-800'
      }`}
    >
      {copied ? <Check size={12} weight="light" /> : <Copy size={12} weight="light" />}
      <span>{copied ? 'Tersalin' : label}</span>
    </button>
  );
}

export function RenderInlines({ nodes }: { nodes: InlineNode[] }) {
  return (
    <>
      {nodes.map((node, idx) => {
        switch (node.t) {
          case 'text':
            return <Fragment key={idx}>{node.v}</Fragment>;
          case 'br':
            return <br key={idx} />;
          case 'code':
            return (
              <code
                key={idx}
                className="inline rounded bg-zinc-800/80 border border-zinc-700/60 px-1.5 py-0.5 font-mono-code text-[12.5px] text-zinc-200 break-all"
              >
                {node.v}
              </code>
            );
          case 'strong':
            return (
              <strong key={idx} className="font-semibold text-zinc-100">
                <RenderInlines nodes={node.c} />
              </strong>
            );
          case 'em':
            return (
              <em key={idx} className="italic text-zinc-200">
                <RenderInlines nodes={node.c} />
              </em>
            );
          case 'link':
            return (
              <a
                key={idx}
                href={node.href}
                target="_blank"
                rel="noreferrer"
                className="text-sky-400 hover:text-sky-300 underline decoration-sky-400/40 underline-offset-4 break-words transition-colors"
              >
                <RenderInlines nodes={node.c} />
              </a>
            );
          default:
            return null;
        }
      })}
    </>
  );
}

export function HardwareCodeWindow({
  language,
  code,
  onNotify,
}: {
  language: string;
  code: string;
  onNotify: (msg: string) => void;
}) {
  const lines = code.split('\n');
  const displayLang = (language || 'code').toLowerCase();

  return (
    <div className="rounded-md border border-zinc-800 bg-[#0C0C0E] overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#111113] border-b border-zinc-800">
        <div className="flex items-center gap-2.5 font-mono-code text-[11px] text-zinc-400">
          <span className="font-medium text-zinc-300">{displayLang}</span>
          <span className="text-zinc-600">·</span>
          <span>{lines.length} baris</span>
        </div>
        <CopyActionPill
          content={code}
          label="Salin"
          onCopied={() => onNotify(`Kode (${displayLang}) disalin`)}
        />
      </div>

      <div className="overflow-x-auto">
        <div className="flex min-w-full py-3 px-3 font-mono-code text-xs sm:text-[13px] leading-6">
          <div
            aria-hidden="true"
            className="select-none pr-3 mr-3 text-right text-zinc-600 border-r border-zinc-800/80 shrink-0"
          >
            {lines.map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <pre className="flex-1 text-zinc-100 whitespace-pre">
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

export function SemanticBlocksRenderer({
  blocks,
  onNotify,
  nested = false,
  headingPrefix = 'sec',
}: {
  blocks: ArchiveContentBlock[];
  onNotify: (msg: string) => void;
  nested?: boolean;
  headingPrefix?: string;
}) {
  let headingCounter = 0;

  return (
    <div className={nested ? 'space-y-2.5' : 'space-y-4'}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'heading': {
            headingCounter += 1;
            const anchorId = `${headingPrefix}-h-${headingCounter}`;
            const cls =
              block.level <= 2
                ? 'font-display text-lg sm:text-xl font-semibold tracking-tight text-zinc-100 pt-4 pb-1.5 border-b border-zinc-800 scroll-mt-20'
                : 'font-display text-base font-semibold text-zinc-200 pt-2 scroll-mt-20';
            return (
              <h3 key={idx} id={anchorId} className={cls}>
                {block.text}
              </h3>
            );
          }

          case 'paragraph':
            return (
              <p
                key={idx}
                className="text-sm sm:text-[15px] leading-7 text-zinc-300 break-words"
              >
                <RenderInlines nodes={block.inlines} />
              </p>
            );

          case 'hr':
            return <hr key={idx} className="border-zinc-800 my-4" />;

          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="border-l-2 border-zinc-600 bg-zinc-900/50 pl-4 pr-4 py-2.5 text-zinc-300"
              >
                <SemanticBlocksRenderer
                  blocks={block.blocks}
                  onNotify={onNotify}
                  nested
                />
              </blockquote>
            );

          case 'list':
            if (block.ordered) {
              return (
                <ol key={idx} className="space-y-2.5">
                  {block.items.map((itemBlocks, itemIdx) => (
                    <li key={itemIdx} className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded border border-zinc-800 bg-zinc-900 px-1.5 font-mono-code text-[11px] font-medium text-zinc-400 shrink-0">
                        {itemIdx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <SemanticBlocksRenderer
                          blocks={itemBlocks}
                          onNotify={onNotify}
                          nested
                        />
                      </div>
                    </li>
                  ))}
                </ol>
              );
            }
            return (
              <ul key={idx} className="space-y-2">
                {block.items.map((itemBlocks, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-3">
                    <span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-zinc-500 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <SemanticBlocksRenderer
                        blocks={itemBlocks}
                        onNotify={onNotify}
                        nested
                      />
                    </div>
                  </li>
                ))}
              </ul>
            );

          case 'code':
            return (
              <HardwareCodeWindow
                key={idx}
                language={block.language}
                code={block.code}
                onNotify={onNotify}
              />
            );

          case 'image':
            return (
              <FigureImage
                key={idx}
                src={block.src}
                alt={block.alt}
                caption={block.caption}
              />
            );

          case 'table':
            return (
              <div
                key={idx}
                className="overflow-x-auto rounded-md border border-zinc-800 bg-[#0C0C0E]"
              >
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  {block.headers.length > 0 && (
                    <thead>
                      <tr className="border-b border-zinc-800 bg-[#111113]">
                        {block.headers.map((hdr, hIdx) => (
                          <th
                            key={hIdx}
                            className="px-3.5 py-2.5 font-mono-code text-[11px] uppercase tracking-wider text-zinc-300 font-semibold"
                          >
                            <RenderInlines nodes={hdr} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody className="divide-y divide-zinc-800/70">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-zinc-900/50 transition-colors">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3.5 py-2 text-zinc-300 text-xs sm:text-[13.5px] leading-relaxed break-words align-top"
                          >
                            <RenderInlines nodes={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}

export { Code };

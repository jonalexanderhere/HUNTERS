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
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono-code text-[11px] border transition-colors cursor-pointer ${
        copied
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          : 'bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 hover:text-white border-white/[0.08]'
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
                className="inline rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono-code text-[0.86em] text-emerald-200 break-words"
              >
                {node.v}
              </code>
            );
          case 'strong':
            return (
              <strong key={idx} className="font-semibold text-white">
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
                className="text-sky-300 hover:text-sky-200 underline decoration-sky-400/35 underline-offset-4 break-words transition-colors"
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
    <div className="my-6 rounded-xl border border-white/[0.08] bg-[#0D0D11] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-white/[0.025] border-b border-white/[0.06]">
        <div className="flex items-center gap-2 font-mono-code text-[11px] text-zinc-400">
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
        <div className="flex min-w-full py-4 px-4 font-mono-code text-[13px] leading-[1.7]">
          {lines.length > 1 && (
            <div
              aria-hidden="true"
              className="select-none pr-4 mr-4 text-right text-zinc-600/80 border-r border-white/[0.06] shrink-0"
            >
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
          )}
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
    <div className={nested ? 'space-y-3' : 'space-y-5'}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'heading': {
            headingCounter += 1;
            const anchorId = `${headingPrefix}-h-${headingCounter}`;
            const cls =
              block.level <= 2
                ? 'font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-white pt-6 pb-2 border-b border-white/[0.07] scroll-mt-24'
                : 'font-display text-lg font-medium tracking-[-0.01em] text-zinc-100 pt-4 scroll-mt-24';
            return (
              <h3 key={idx} id={anchorId} className={cls}>
                {block.text}
              </h3>
            );
          }

          case 'paragraph':
            return (
              <p key={idx} className="reader-prose break-words">
                <RenderInlines nodes={block.inlines} />
              </p>
            );

          case 'hr':
            return <hr key={idx} className="border-white/[0.08] my-8" />;

          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="my-5 rounded-r-xl border-l-2 border-emerald-400/50 bg-white/[0.025] pl-5 pr-5 py-3.5 text-zinc-300"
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
                <ol key={idx} className="space-y-3 my-4">
                  {block.items.map((itemBlocks, itemIdx) => (
                    <li key={itemIdx} className="flex items-start gap-3.5">
                      <span className="mt-1 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-white/[0.05] px-1.5 font-mono-code text-[11px] font-medium text-zinc-400 shrink-0">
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
              <ul key={idx} className="space-y-2.5 my-4">
                {block.items.map((itemBlocks, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-3.5">
                    <span className="mt-3 h-1.5 w-1.5 rounded-full bg-zinc-500 shrink-0" />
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
                className="my-6 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0D0D11]"
              >
                <table className="w-full text-left border-collapse text-sm">
                  {block.headers.length > 0 && (
                    <thead>
                      <tr className="border-b border-white/[0.07] bg-white/[0.025]">
                        {block.headers.map((hdr, hIdx) => (
                          <th
                            key={hIdx}
                            className="px-4 py-3 font-mono-code text-[11px] uppercase tracking-wider text-zinc-300 font-medium"
                          >
                            <RenderInlines nodes={hdr} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody className="divide-y divide-white/[0.05]">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-white/[0.02] transition-colors">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-4 py-3 text-zinc-300 text-sm leading-relaxed break-words align-top"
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

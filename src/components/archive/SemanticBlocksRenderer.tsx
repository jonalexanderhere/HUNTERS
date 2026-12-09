import { Fragment, useState } from 'react';
import { Check, Code, Copy, TerminalWindow } from '@phosphor-icons/react';
import type { ArchiveContentBlock, InlineNode } from '../../types/archive';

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
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono-code text-[11px] ring-1 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] cursor-pointer ${
        copied
          ? 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/40'
          : 'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white ring-white/[0.1]'
      }`}
    >
      {copied ? <Check size={13} weight="light" /> : <Copy size={13} weight="light" />}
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
                className="inline rounded-md bg-white/[0.07] ring-1 ring-white/[0.12] px-1.5 py-0.5 font-mono-code text-[12.5px] text-rose-200 break-all"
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
                className="text-sky-300 hover:text-sky-200 underline decoration-sky-400/40 underline-offset-4 break-words transition-colors"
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
  const displayLang = (language || 'poc').toUpperCase();

  return (
    <div className="p-1 rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.09]">
      <div className="rounded-[calc(1rem-0.125rem)] bg-[#050508] overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
        <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.025] border-b border-white/[0.07]">
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/45 ring-1 ring-rose-400/30" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/40 ring-1 ring-amber-300/25" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/40 ring-1 ring-emerald-300/25" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25 px-2.5 py-0.5 font-mono-code text-[10px] font-medium tracking-wider">
              <TerminalWindow size={12} weight="light" />
              {displayLang}
            </span>
            <span className="font-mono-code text-[11px] text-zinc-500">
              {lines.length} baris
            </span>
          </div>
          <CopyActionPill
            content={code}
            label="Salin PoC"
            onCopied={() => onNotify(`PoC / Kode (${displayLang}) disalin ke clipboard`)}
          />
        </div>

        <div className="overflow-x-auto">
          <div className="flex min-w-full py-3.5 px-3.5 font-mono-code text-xs sm:text-[13px] leading-6">
            <div
              aria-hidden="true"
              className="select-none pr-3.5 mr-3.5 text-right text-zinc-600 border-r border-white/[0.06] shrink-0"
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
                ? 'font-display text-xl sm:text-2xl font-medium tracking-tight text-zinc-100 pt-4 pb-1 border-b border-white/[0.06] scroll-mt-28'
                : 'font-display text-base sm:text-lg font-medium text-rose-200 pt-2 scroll-mt-28';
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
                className="text-sm sm:text-[15.5px] leading-7 text-zinc-300 break-words"
              >
                <RenderInlines nodes={block.inlines} />
              </p>
            );

          case 'hr':
            return <hr key={idx} className="border-white/[0.08] my-4" />;

          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="border-l-2 border-rose-400/75 bg-white/[0.025] rounded-r-2xl pl-4 pr-4 py-3.5 text-zinc-300"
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
                <ol key={idx} className="space-y-3">
                  {block.items.map((itemBlocks, itemIdx) => (
                    <li key={itemIdx} className="flex items-start gap-3">
                      <span className="mt-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500/15 ring-1 ring-rose-500/30 px-1.5 font-mono-code text-[11px] font-semibold text-rose-300 shrink-0">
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
              <ul key={idx} className="space-y-2.5">
                {block.items.map((itemBlocks, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-3">
                    <span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-rose-400/80 shrink-0" />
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

          case 'table':
            return (
              <div
                key={idx}
                className="overflow-x-auto rounded-2xl ring-1 ring-white/[0.1] bg-[#06060A]"
              >
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  {block.headers.length > 0 && (
                    <thead>
                      <tr className="border-b border-white/[0.1] bg-white/[0.035]">
                        {block.headers.map((hdr, hIdx) => (
                          <th
                            key={hIdx}
                            className="px-4 py-3 font-mono-code text-[11px] uppercase tracking-wider text-zinc-200 font-semibold"
                          >
                            <RenderInlines nodes={hdr} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody className="divide-y divide-white/[0.06]">
                    {block.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="hover:bg-white/[0.025] transition-colors"
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-4 py-2.5 text-zinc-300 text-xs sm:text-[13.5px] leading-relaxed break-words align-top"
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

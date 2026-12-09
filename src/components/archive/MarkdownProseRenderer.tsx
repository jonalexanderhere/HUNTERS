import { Fragment, useState, type ReactNode } from 'react';
import { Check, Copy, CaretRight } from '@phosphor-icons/react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { FigureImage } from './FigureImage';

function CopySnippetBtn({ code, onCopied }: { code: string; onCopied?: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          onCopied?.();
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          // ignore
        }
      }}
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono-code text-[11px] border transition-colors cursor-pointer ${
        copied
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          : 'bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 hover:text-white border-white/[0.08]'
      }`}
    >
      {copied ? <Check size={12} weight="light" /> : <Copy size={12} weight="light" />}
      <span>{copied ? 'Tersalin' : 'Salin'}</span>
    </button>
  );
}

/**
 * Unescape Pandoc/GitHub-escaped LaTeX fragments (e.g. `\left\[` -> `\left[`, `v\_{11}` -> `v_{11}`)
 * while preserving genuine TeX linebreaks (`\\`).
 */
function cleanMathLatex(raw: string): string {
  return raw
    .replace(/(\\\\)|\\(\[|\]|_|\*)/g, (_, dbl: string, esc: string) => (dbl ? dbl : esc))
    .trim();
}

function renderKatexHtml(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(cleanMathLatex(expr), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return '';
  }
}

function isLikelyCurrency(inner: string): boolean {
  const t = inner.trim();
  if (!t) return true;
  if (/^\d[\d,.\s]*(?:[kKmMbBtT]|k\+|m\+|usd|eur|idr|btc|eth)?$/i.test(t)) return true;
  if (/^\d[\d,.]*\s*[-–]\s*\$?\d/.test(t)) return true;
  return false;
}

function unescapePlainMarkdown(text: string): string {
  return text.replace(/\\([\\[\](){}*_#+\-.!`>~|])/g, '$1');
}

function normalizeInlineHtml(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(?:font|span|center|u|ins|mark|small|big)(?:\s+[^>]*)?>/gi, '')
    .replace(/<(?:b|strong)(?:\s+[^>]*)?>(.*?)<\/(?:b|strong)>/gi, '**$1**')
    .replace(/<(?:em|i)(?:\s+[^>]*)?>(.*?)<\/(?:em|i)>/gi, '*$1*')
    .replace(/<(?:code|tt)(?:\s+[^>]*)?>(.*?)<\/(?:code|tt)>/gi, '`$1`')
    .replace(/<(?:del|s|strike)(?:\s+[^>]*)?>(.*?)<\/(?:del|s|strike)>/gi, '~~$1~~');
}

function extractAttr(tag: string, attr: string): string {
  const m = tag.match(new RegExp(`\\b${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m?.[1] ?? m?.[2] ?? m?.[3] ?? '';
}

const INLINE_TOKEN_RE =
  /(`[^`\n]+`|\$(?!\s)(?:\\\$|[^$\n])+?(?<!\s)\$(?!\d)|!\[[^\]]*\]\(https?:\/\/[^)\s]+\)|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|<img\s+[^>]*src=["']https?:\/\/[^"']+["'][^>]*\/?>|<a\s+[^>]*href=["']https?:\/\/[^"']+["'][^>]*>[\s\S]*?<\/a>|\*\*[^*\n]+\*\*|~~[^~\n]+~~|\*(?!\s)[^*\n]+?(?<!\s)\*)/gi;

function renderInlineMarkdown(text: string): ReactNode[] {
  const prepped = normalizeInlineHtml(text);
  const tokens = prepped.split(INLINE_TOKEN_RE);
  return tokens.map((tok, idx) => {
    if (!tok) return null;

    // Inline code
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={idx}
          className="inline rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono-code text-[0.86em] text-emerald-200 break-words"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }

    // Inline KaTeX math ($...$)
    if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
      const inner = tok.slice(1, -1);
      if (!isLikelyCurrency(inner)) {
        const html = renderKatexHtml(inner, inner.includes('\\begin{'));
        if (html) {
          return (
            <span
              key={idx}
              className="inline-block max-w-full overflow-x-auto align-middle px-0.5 text-zinc-100"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
      }
      return <Fragment key={idx}>{tok}</Fragment>;
    }

    // Markdown image
    const imgMatch = tok.match(/^!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)$/);
    if (imgMatch) {
      return <FigureImage key={idx} src={imgMatch[2]} alt={unescapePlainMarkdown(imgMatch[1])} />;
    }

    // HTML <img ...>
    if (/^<img\s/i.test(tok)) {
      const src = extractAttr(tok, 'src');
      const alt = extractAttr(tok, 'alt');
      if (src.startsWith('http://') || src.startsWith('https://')) {
        return <FigureImage key={idx} src={src} alt={alt} />;
      }
    }

    // Markdown link
    const linkMatch = tok.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noreferrer"
          className="text-sky-300 hover:text-sky-200 underline decoration-sky-400/35 underline-offset-4 break-words"
        >
          {renderInlineMarkdown(linkMatch[1])}
        </a>
      );
    }

    // HTML <a href="...">label</a>
    const htmlLinkMatch = tok.match(/^<a\s+([^>]*)>([\s\S]*?)<\/a>$/i);
    if (htmlLinkMatch) {
      const href = extractAttr(`<a ${htmlLinkMatch[1]}>`, 'href');
      if (href.startsWith('http://') || href.startsWith('https://')) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="text-sky-300 hover:text-sky-200 underline decoration-sky-400/35 underline-offset-4 break-words"
          >
            {renderInlineMarkdown(htmlLinkMatch[2])}
          </a>
        );
      }
    }

    // Bold
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {renderInlineMarkdown(tok.slice(2, -2))}
        </strong>
      );
    }

    // Strikethrough
    if (tok.startsWith('~~') && tok.endsWith('~~') && tok.length > 4) {
      return (
        <del key={idx} className="text-zinc-500 line-through">
          {renderInlineMarkdown(tok.slice(2, -2))}
        </del>
      );
    }

    // Italic
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={idx} className="italic text-zinc-200">
          {renderInlineMarkdown(tok.slice(1, -1))}
        </em>
      );
    }

    return <Fragment key={idx}>{unescapePlainMarkdown(tok)}</Fragment>;
  });
}

function splitTableCells(row: string): string[] {
  const trimmed = row.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cur = '';
  let inCode = false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '\\' && trimmed[i + 1] === '|' && !inCode) {
      cur += '|';
      i++;
      continue;
    }
    if (ch === '`') inCode = !inCode;
    if (ch === '|' && !inCode) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

const TABLE_SEP_RE = /^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/;

const CALLOUT_STYLES: Record<string, { label: string; border: string; badge: string }> = {
  NOTE: {
    label: 'Catatan',
    border: 'border-sky-400/50 bg-sky-500/[0.04]',
    badge: 'text-sky-300',
  },
  TIP: {
    label: 'Tip',
    border: 'border-emerald-400/50 bg-emerald-500/[0.04]',
    badge: 'text-emerald-300',
  },
  IMPORTANT: {
    label: 'Penting',
    border: 'border-violet-400/50 bg-violet-500/[0.04]',
    badge: 'text-violet-300',
  },
  WARNING: {
    label: 'Peringatan',
    border: 'border-amber-400/50 bg-amber-500/[0.04]',
    badge: 'text-amber-300',
  },
  CAUTION: {
    label: 'Perhatian',
    border: 'border-rose-400/50 bg-rose-500/[0.04]',
    badge: 'text-rose-300',
  },
};

function MathBlock({ expr, rawKey }: { expr: string; rawKey: number }) {
  const html = renderKatexHtml(expr, true);
  if (!html) {
    return (
      <pre
        key={rawKey}
        className="my-4 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0D0D11] p-4 font-mono-code text-xs text-zinc-200"
      >
        {expr}
      </pre>
    );
  }
  return (
    <div
      key={rawKey}
      className="my-5 overflow-x-auto rounded-xl border border-white/[0.06] bg-white/[0.015] px-4 py-3.5 text-center text-zinc-100"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function isSpecialBlockStart(line: string, nextLine?: string): boolean {
  const trimmed = line.trim();
  const trimStart = line.trimStart();
  if (!trimmed) return true;
  if (trimStart.startsWith('```') || trimStart.startsWith('~~~')) return true;
  if (trimmed.startsWith('$$') || /^\\\[\s*$/.test(trimmed)) return true;
  if (/^\$\\begin\{/.test(trimmed)) return true;
  if (/^(#{1,6})\s+/.test(line)) return true;
  if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) return true;
  if (trimStart.startsWith('>')) return true;
  if (/^\s*\d+[.)]\s+/.test(line)) return true;
  if (/^\s*[-*+]\s+/.test(line)) return true;
  if (/^<(?:details|\/details|table|div|\/div|p\b|\/p|center|\/center|br\s*\/?>|hr\s*\/?>|img\b)/i.test(trimmed)) {
    return true;
  }
  if (/^\[?!\[[^\]]*\]\(https?:\/\/[^)\s]+\)/.test(trimmed)) return true;
  if (line.includes('|') && nextLine !== undefined && TABLE_SEP_RE.test(nextLine)) return true;
  return false;
}

export function MarkdownProseRenderer({
  markdown,
  onNotify,
  nested = false,
}: {
  markdown: string;
  onNotify?: (msg: string) => void;
  nested?: boolean;
}) {
  const lines = markdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const elements: ReactNode[] = [];
  let i = 0;
  let keyCounter = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    const trimStart = line.trimStart();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Fenced code blocks (``` or ~~~)
    if (trimStart.startsWith('```') || trimStart.startsWith('~~~')) {
      const fence = trimStart.startsWith('~~~') ? '~~~' : '```';
      const lang = trimStart.slice(fence.length).trim() || 'code';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith(fence)) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const codeBody = codeLines.join('\n');
      elements.push(
        <div
          key={keyCounter++}
          className="my-6 rounded-xl border border-white/[0.08] bg-[#0D0D11] overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-2 bg-white/[0.025] border-b border-white/[0.06]">
            <div className="flex items-center gap-2 font-mono-code text-[11px] text-zinc-400">
              <span className="font-medium text-zinc-300">{lang.toLowerCase()}</span>
              <span className="text-zinc-600">·</span>
              <span>{codeLines.length} baris</span>
            </div>
            <CopySnippetBtn
              code={codeBody}
              onCopied={() => onNotify?.(`Snippet ${lang} disalin`)}
            />
          </div>
          <div className="overflow-x-auto">
            <div className="flex min-w-full py-4 px-4 font-mono-code text-[13px] leading-[1.7]">
              {codeLines.length > 1 && (
                <div
                  aria-hidden="true"
                  className="select-none pr-4 mr-4 text-right text-zinc-600/80 border-r border-white/[0.06] shrink-0"
                >
                  {codeLines.map((_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>
              )}
              <pre className="flex-1 text-zinc-100 whitespace-pre">
                <code>{codeBody}</code>
              </pre>
            </div>
          </div>
        </div>
      );
      continue;
    }

    // 2. Display math blocks: $$...$$, \[...\], or standalone $\begin{...}...\end{...}$
    if (trimmed.startsWith('$$')) {
      const single = trimmed.match(/^\$\$([\s\S]+)\$\$$/);
      if (single && trimmed.length > 4) {
        elements.push(<MathBlock key={keyCounter} rawKey={keyCounter++} expr={single[1]} />);
        i++;
        continue;
      }
      const mathLines: string[] = [trimmed.slice(2)];
      i++;
      while (i < lines.length && !lines[i].includes('$$')) {
        mathLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        const endLine = lines[i];
        const idxEnd = endLine.indexOf('$$');
        if (idxEnd > 0) mathLines.push(endLine.slice(0, idxEnd));
        i++;
      }
      elements.push(<MathBlock key={keyCounter} rawKey={keyCounter++} expr={mathLines.join('\n')} />);
      continue;
    }

    if (/^\\\[\s*$/.test(trimmed)) {
      const mathLines: string[] = [];
      i++;
      while (i < lines.length && !/^\\\]\s*$/.test(lines[i].trim())) {
        mathLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      elements.push(<MathBlock key={keyCounter} rawKey={keyCounter++} expr={mathLines.join('\n')} />);
      continue;
    }

    if (/^\$\\begin\{/.test(trimmed)) {
      if (/\\end\{[^}]+\}\$$/.test(trimmed)) {
        elements.push(
          <MathBlock key={keyCounter} rawKey={keyCounter++} expr={trimmed.slice(1, -1)} />
        );
        i++;
        continue;
      }
      const mathLines: string[] = [trimmed.slice(1)];
      i++;
      while (i < lines.length) {
        const cur = lines[i];
        if (cur.trim().endsWith('$') && !cur.trim().endsWith('\\$')) {
          mathLines.push(cur.trim().slice(0, -1));
          i++;
          break;
        }
        mathLines.push(cur);
        i++;
      }
      elements.push(<MathBlock key={keyCounter} rawKey={keyCounter++} expr={mathLines.join('\n')} />);
      continue;
    }

    // 3. HTML <details> collapsible block
    if (/^<details(?:\s|>|$)/i.test(trimmed)) {
      const blockLines: string[] = [line];
      let depth = (line.match(/<details\b/gi) || []).length - (line.match(/<\/details>/gi) || []).length;
      i++;
      while (i < lines.length && depth > 0) {
        const cur = lines[i];
        blockLines.push(cur);
        depth += (cur.match(/<details\b/gi) || []).length - (cur.match(/<\/details>/gi) || []).length;
        i++;
      }
      const joined = blockLines.join('\n');
      const sumMatch = joined.match(/<summary(?:\s[^>]*)?>([\s\S]*?)<\/summary>/i);
      const summaryText = sumMatch ? sumMatch[1].replace(/<[^>]+>/g, '').trim() : 'Detail Write-Up';
      const innerBody = joined
        .replace(/^[\s\S]*?<details(?:\s[^>]*)?>/i, '')
        .replace(/<\/details>\s*$/i, '')
        .replace(/<summary(?:\s[^>]*)?>[\s\S]*?<\/summary>/i, '')
        .trim();

      elements.push(
        <details
          key={keyCounter++}
          className="group my-5 rounded-xl border border-white/[0.08] bg-white/[0.02] overflow-hidden"
        >
          <summary className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-zinc-200 hover:text-white hover:bg-white/[0.03] cursor-pointer list-none select-none transition-colors">
            <CaretRight
              size={14}
              className="text-zinc-400 shrink-0 transition-transform group-open:rotate-90"
            />
            <span>{renderInlineMarkdown(summaryText)}</span>
          </summary>
          {innerBody && (
            <div className="px-4 pb-4 pt-2 border-t border-white/[0.06]">
              <MarkdownProseRenderer markdown={innerBody} onNotify={onNotify} nested />
            </div>
          )}
        </details>
      );
      continue;
    }

    // 4. Harmless HTML block wrappers / standalone HTML tags (<p align="center">, <div>, <br>, <hr>)
    if (/^<(?:\/?(?:p|div|center)\b[^>]*|br\s*\/?)>$/i.test(trimmed)) {
      i++;
      continue;
    }
    if (/^<hr\s*\/?>$/i.test(trimmed)) {
      elements.push(<hr key={keyCounter++} className="border-white/[0.08] my-8" />);
      i++;
      continue;
    }
    // Single-line wrapper like <p align="center"><img .../></p> or <div align="center">text</div>
    const wrappedHtmlMatch = trimmed.match(/^<(?:p|div|center)(?:\s[^>]*)?>([\s\S]*?)<\/(?:p|div|center)>$/i);
    if (wrappedHtmlMatch) {
      const inner = wrappedHtmlMatch[1].trim();
      if (inner) {
        const innerImg = inner.match(/^<img\s+([^>]*)\/?>$/i);
        if (innerImg) {
          const src = extractAttr(inner, 'src');
          const alt = extractAttr(inner, 'alt');
          if (src.startsWith('http://') || src.startsWith('https://')) {
            elements.push(<FigureImage key={keyCounter++} src={src} alt={alt} />);
            i++;
            continue;
          }
        }
        elements.push(
          <div key={keyCounter++} className="reader-prose break-words">
            {renderInlineMarkdown(inner)}
          </div>
        );
      }
      i++;
      continue;
    }

    // 5. HTML <table>...</table> block
    if (/^<table\b/i.test(trimmed)) {
      const tblLines: string[] = [line];
      i++;
      while (i < lines.length && !/<\/table>/i.test(tblLines[tblLines.length - 1])) {
        tblLines.push(lines[i]);
        i++;
      }
      const rawHtml = tblLines.join('\n');
      const rowMatches = [...rawHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
      const parsedRows = rowMatches.map((rm) =>
        [...rm[1].matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)].map((cm) =>
          cm[1].replace(/\s+/g, ' ').trim()
        )
      );
      if (parsedRows.length > 0) {
        const head = parsedRows[0];
        const body = parsedRows.slice(1);
        elements.push(
          <div
            key={keyCounter++}
            className="my-6 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0D0D11]"
          >
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead className="bg-white/[0.03] border-b border-white/[0.08] text-zinc-200">
                <tr>
                  {head.map((cell, ci) => (
                    <th key={ci} className="px-4 py-2.5 font-medium whitespace-nowrap">
                      {renderInlineMarkdown(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              {body.length > 0 && (
                <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                  {body.map((row, ri) => (
                    <tr key={ri} className="hover:bg-white/[0.02]">
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-4 py-2.5 align-top break-words">
                          {renderInlineMarkdown(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        );
        continue;
      }
    }

    // 6. Markdown Pipe Table
    if (line.includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1])) {
      const headers = splitTableCells(line);
      const alignments = splitTableCells(lines[i + 1]).map((sep) => {
        const s = sep.trim();
        if (s.startsWith(':') && s.endsWith(':')) return 'text-center';
        if (s.endsWith(':')) return 'text-right';
        return 'text-left';
      });
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|') && !lines[i].trimStart().startsWith('```')) {
        bodyRows.push(splitTableCells(lines[i]));
        i++;
      }
      elements.push(
        <div
          key={keyCounter++}
          className="my-6 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0D0D11]"
        >
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead className="bg-white/[0.03] border-b border-white/[0.08] text-zinc-200">
              <tr>
                {headers.map((cell, ci) => (
                  <th key={ci} className={`px-4 py-2.5 font-medium ${alignments[ci] || 'text-left'}`}>
                    {renderInlineMarkdown(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            {bodyRows.length > 0 && (
              <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                {bodyRows.map((row, ri) => (
                  <tr key={ri} className="hover:bg-white/[0.02]">
                    {headers.map((_, ci) => (
                      <td
                        key={ci}
                        className={`px-4 py-2.5 align-top break-words ${alignments[ci] || 'text-left'}`}
                      >
                        {renderInlineMarkdown(row[ci] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      );
      continue;
    }

    // 7. Standalone Markdown / HTML image
    const mdImgMatch =
      trimmed.match(/^\[?!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)\]?(?:\([^)]*\))?$/) ||
      trimmed.match(/^<img\s+[^>]*src=["'](https?:\/\/[^"']+)["'][^>]*\/?>$/i);
    if (mdImgMatch) {
      const isHtml = trimmed.toLowerCase().startsWith('<img');
      const srcUrl = isHtml ? mdImgMatch[1] : mdImgMatch[2];
      const altTxt = isHtml ? extractAttr(trimmed, 'alt') : mdImgMatch[1];
      elements.push(<FigureImage key={keyCounter++} src={srcUrl} alt={unescapePlainMarkdown(altTxt)} />);
      i++;
      continue;
    }

    // 8. Headings (# to ######)
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2].replace(/\s+#+\s*$/, '').trim();
      const cls =
        level <= 2
          ? 'font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-white pt-6 pb-2 border-b border-white/[0.07] scroll-mt-24'
          : 'font-display text-lg font-medium tracking-[-0.01em] text-zinc-100 pt-4 scroll-mt-24';
      elements.push(
        <h3
          key={keyCounter++}
          data-toc-heading={!nested && level <= 4 ? 'true' : undefined}
          className={cls}
        >
          {renderInlineMarkdown(content)}
        </h3>
      );
      i++;
      continue;
    }

    // 9. Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      elements.push(<hr key={keyCounter++} className="border-white/[0.08] my-8" />);
      i++;
      continue;
    }

    // 10. Blockquote + GitHub Alert Callouts ([!NOTE], [!TIP], [!WARNING], [!IMPORTANT], [!CAUTION])
    if (trimStart.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quoteLines.push(lines[i].trimStart().replace(/^>\s?/, ''));
        i++;
      }
      const firstLine = quoteLines[0]?.trim() || '';
      const alertMatch = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/i);
      const alertKey = alertMatch ? alertMatch[1].toUpperCase() : '';
      const alertStyle = alertKey ? CALLOUT_STYLES[alertKey] : null;
      const bodyQuoteLines = alertStyle ? quoteLines.slice(1) : quoteLines;

      elements.push(
        <blockquote
          key={keyCounter++}
          className={`my-5 rounded-r-xl border-l-2 pl-5 pr-5 py-3.5 reader-prose space-y-2 ${
            alertStyle ? alertStyle.border : 'border-emerald-400/50 bg-white/[0.025]'
          }`}
        >
          {alertStyle && (
            <div className={`font-mono-code text-[11px] font-semibold uppercase tracking-wider ${alertStyle.badge}`}>
              {alertStyle.label}
            </div>
          )}
          {bodyQuoteLines.filter(Boolean).map((ql, qIdx) => (
            <p key={qIdx}>{renderInlineMarkdown(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // 11. Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '').trim());
        i++;
      }
      elements.push(
        <ol key={keyCounter++} className="space-y-3 my-4">
          {items.map((it, idx) => (
            <li key={idx} className="flex items-start gap-3.5 reader-prose">
              <span className="mt-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-white/[0.05] px-1.5 font-mono-code text-[11px] font-medium text-zinc-400 shrink-0">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1 break-words">{renderInlineMarkdown(it)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // 12. Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, '').trim());
        i++;
      }
      elements.push(
        <ul key={keyCounter++} className="space-y-2.5 my-4">
          {items.map((it, idx) => (
            <li key={idx} className="flex items-start gap-3.5 reader-prose">
              <span className="mt-3 h-1.5 w-1.5 rounded-full bg-zinc-500 shrink-0" />
              <span className="min-w-0 flex-1 break-words">{renderInlineMarkdown(it)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 13. Plain paragraph
    const paraLines: string[] = [];
    while (i < lines.length && !isSpecialBlockStart(lines[i], lines[i + 1])) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      elements.push(
        <p key={keyCounter++} className="reader-prose break-words">
          {renderInlineMarkdown(paraLines.join(' '))}
        </p>
      );
    } else {
      i++;
    }
  }

  return <div className="space-y-5">{elements}</div>;
}

import { Fragment, useState, type ReactNode } from 'react';
import { Check, Code, Copy } from '@phosphor-icons/react';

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
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono-code text-[11px] ring-1 transition-colors cursor-pointer ${
        copied
          ? 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/40'
          : 'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white ring-white/[0.1]'
      }`}
    >
      {copied ? <Check size={13} weight="bold" /> : <Copy size={13} />}
      <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
    </button>
  );
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g);
  return tokens.map((tok, idx) => {
    if (!tok) return null;
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={idx}
          className="inline rounded-md bg-white/[0.07] ring-1 ring-white/[0.11] px-1.5 py-0.5 font-mono-code text-[12.5px] text-rose-200 break-all"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-zinc-100">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    const linkMatch = tok.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noreferrer"
          className="text-sky-300 hover:text-sky-200 underline decoration-sky-400/40 underline-offset-4 break-all"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <Fragment key={idx}>{tok}</Fragment>;
  });
}

export function MarkdownProseRenderer({
  markdown,
  onNotify,
}: {
  markdown: string;
  onNotify?: (msg: string) => void;
}) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const elements: ReactNode[] = [];
  let i = 0;
  let keyCounter = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.trimStart().startsWith('```')) {
      const lang = line.trimStart().slice(3).trim() || 'code';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const codeBody = codeLines.join('\n');
      const dispLang = lang.toUpperCase();
      elements.push(
        <div
          key={keyCounter++}
          className="rounded-2xl bg-[#060609] ring-1 ring-white/[0.11] overflow-hidden my-3"
        >
          <div className="flex items-center justify-between px-3.5 py-2 bg-white/[0.035] border-b border-white/[0.07]">
            <div className="flex items-center gap-2 font-mono-code text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold">
                <Code size={12} />
                {dispLang}
              </span>
              <span className="text-zinc-500">{codeLines.length} baris</span>
            </div>
            <CopySnippetBtn
              code={codeBody}
              onCopied={() => onNotify?.(`Snippet ${dispLang} disalin`)}
            />
          </div>
          <div className="overflow-x-auto">
            <div className="flex min-w-full py-3.5 px-3 font-mono-code text-xs sm:text-[13px] leading-6">
              <div
                aria-hidden="true"
                className="select-none pr-3.5 mr-3.5 text-right text-zinc-600 border-r border-white/[0.06] shrink-0"
              >
                {codeLines.map((_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <pre className="flex-1 text-zinc-100 whitespace-pre">
                <code>{codeBody}</code>
              </pre>
            </div>
          </div>
        </div>
      );
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2].trim();
      const cls =
        level === 1
          ? 'font-display text-2xl sm:text-3xl font-medium text-zinc-100 pt-4'
          : level === 2
            ? 'font-display text-xl sm:text-2xl font-medium text-zinc-100 pt-3 border-t border-white/[0.06]'
            : 'font-display text-base sm:text-lg font-medium text-rose-200 pt-2';
      elements.push(
        <h3 key={keyCounter++} className={cls}>
          {renderInlineMarkdown(content)}
        </h3>
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      elements.push(<hr key={keyCounter++} className="border-white/[0.08] my-4" />);
      i++;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quoteLines.push(lines[i].trimStart().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={keyCounter++}
          className="border-l-2 border-rose-400/75 bg-white/[0.025] rounded-r-2xl pl-4 pr-4 py-3 text-sm text-zinc-300 space-y-1.5"
        >
          {quoteLines.filter(Boolean).map((ql, qIdx) => (
            <p key={qIdx}>{renderInlineMarkdown(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '').trim());
        i++;
      }
      elements.push(
        <ol key={keyCounter++} className="space-y-2.5">
          {items.map((it, idx) => (
            <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] leading-7 text-zinc-300">
              <span className="mt-1 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-rose-500/15 ring-1 ring-rose-500/30 px-1.5 font-mono-code text-[11px] font-semibold text-rose-300 shrink-0">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1 break-words">{renderInlineMarkdown(it)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, '').trim());
        i++;
      }
      elements.push(
        <ul key={keyCounter++} className="space-y-2">
          {items.map((it, idx) => (
            <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] leading-7 text-zinc-300">
              <span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-rose-400/80 shrink-0" />
              <span className="min-w-0 flex-1 break-words">{renderInlineMarkdown(it)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Normal paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trimStart().startsWith('```') &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !lines[i].trimStart().startsWith('>') &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    elements.push(
      <p
        key={keyCounter++}
        className="text-sm sm:text-[15px] leading-7 text-zinc-300 break-words"
      >
        {renderInlineMarkdown(paraLines.join(' '))}
      </p>
    );
  }

  return <div className="space-y-4">{elements}</div>;
}

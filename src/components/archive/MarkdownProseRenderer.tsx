import { Fragment, useState, type ReactNode } from 'react';
import { Check, Copy } from '@phosphor-icons/react';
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
      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono-code text-[11px] border transition-colors cursor-pointer ${
        copied
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-zinc-100 border-zinc-800'
      }`}
    >
      {copied ? <Check size={12} weight="light" /> : <Copy size={12} weight="light" />}
      <span>{copied ? 'Tersalin' : 'Salin'}</span>
    </button>
  );
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens = text.split(
    /(`[^`]+`|\*\*[^*]+\*\*|!\[[^\]]*\]\(https?:\/\/[^)\s]+\)|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g
  );
  return tokens.map((tok, idx) => {
    if (!tok) return null;
    const imgMatch = tok.match(/^!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)$/);
    if (imgMatch) {
      return <FigureImage key={idx} src={imgMatch[2]} alt={imgMatch[1]} />;
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={idx}
          className="inline rounded bg-zinc-800/80 border border-zinc-700/60 px-1.5 py-0.5 font-mono-code text-[12.5px] text-zinc-200 break-all"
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
          className="text-sky-400 hover:text-sky-300 underline decoration-sky-400/40 underline-offset-4 break-all"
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
      elements.push(
        <div
          key={keyCounter++}
          className="rounded-md border border-zinc-800 bg-[#0C0C0E] overflow-hidden my-3"
        >
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#111113] border-b border-zinc-800">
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
            <div className="flex min-w-full py-3 px-3 font-mono-code text-xs sm:text-[13px] leading-6">
              <div
                aria-hidden="true"
                className="select-none pr-3 mr-3 text-right text-zinc-600 border-r border-zinc-800/80 shrink-0"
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

    const trimmedLine = line.trim();
    const mdImgMatch =
      trimmedLine.match(/^\[?!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)\]?(?:\([^)]*\))?$/) ||
      trimmedLine.match(/^<img[^>]+src=["'](https?:\/\/[^"']+)["'][^>]*>$/i);
    if (mdImgMatch) {
      const isHtml = trimmedLine.toLowerCase().startsWith('<img');
      const srcUrl = isHtml ? mdImgMatch[1] : mdImgMatch[2];
      const altMatch = isHtml ? trimmedLine.match(/alt=["']([^"']*)["']/i) : null;
      const altTxt = isHtml ? altMatch?.[1] ?? '' : mdImgMatch[1];
      elements.push(<FigureImage key={keyCounter++} src={srcUrl} alt={altTxt} />);
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2].trim();
      const cls =
        level <= 2
          ? 'font-display text-lg sm:text-xl font-semibold text-zinc-100 pt-4 pb-1.5 border-b border-zinc-800'
          : 'font-display text-base font-semibold text-zinc-200 pt-2';
      elements.push(
        <h3 key={keyCounter++} className={cls}>
          {renderInlineMarkdown(content)}
        </h3>
      );
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      elements.push(<hr key={keyCounter++} className="border-zinc-800 my-4" />);
      i++;
      continue;
    }

    if (line.trimStart().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quoteLines.push(lines[i].trimStart().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={keyCounter++}
          className="border-l-2 border-zinc-600 bg-zinc-900/50 pl-4 pr-4 py-2.5 text-sm text-zinc-300 space-y-1.5"
        >
          {quoteLines.filter(Boolean).map((ql, qIdx) => (
            <p key={qIdx}>{renderInlineMarkdown(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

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
              <span className="mt-1 inline-flex h-5 min-w-5 items-center justify-center rounded border border-zinc-800 bg-zinc-900 px-1.5 font-mono-code text-[11px] font-medium text-zinc-400 shrink-0">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1 break-words">{renderInlineMarkdown(it)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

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
              <span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-zinc-500 shrink-0" />
              <span className="min-w-0 flex-1 break-words">{renderInlineMarkdown(it)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trimStart().startsWith('```') &&
      !/^\[?!\[[^\]]*\]\(https?:\/\/[^)\s]+\)/.test(lines[i].trim()) &&
      !/^<img\s/i.test(lines[i].trim()) &&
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

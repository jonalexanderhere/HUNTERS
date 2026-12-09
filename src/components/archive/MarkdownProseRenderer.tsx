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
          className="inline rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono-code text-[0.86em] text-emerald-200 break-words"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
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
          className="text-sky-300 hover:text-sky-200 underline decoration-sky-400/35 underline-offset-4 break-words"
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
          ? 'font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-white pt-6 pb-2 border-b border-white/[0.07] scroll-mt-24'
          : 'font-display text-lg font-medium tracking-[-0.01em] text-zinc-100 pt-4 scroll-mt-24';
      elements.push(
        <h3 key={keyCounter++} className={cls}>
          {renderInlineMarkdown(content)}
        </h3>
      );
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      elements.push(<hr key={keyCounter++} className="border-white/[0.08] my-8" />);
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
          className="my-5 rounded-r-xl border-l-2 border-emerald-400/50 bg-white/[0.025] pl-5 pr-5 py-3.5 reader-prose space-y-2"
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
      <p key={keyCounter++} className="reader-prose break-words">
        {renderInlineMarkdown(paraLines.join(' '))}
      </p>
    );
  }

  return <div className="space-y-5">{elements}</div>;
}

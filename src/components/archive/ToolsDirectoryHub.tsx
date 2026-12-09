import { useMemo, useState } from 'react';
import {
  ArrowSquareOut,
  Check,
  Copy,
  MagnifyingGlass,
  TerminalWindow,
  Wrench,
} from '@phosphor-icons/react';
import type { ToolDirectoryEntry, ToolsDirectoryBundle } from '../../types/archive';

interface ToolsDirectoryHubProps {
  bundle: ToolsDirectoryBundle | null;
  loading: boolean;
  onNotify: (msg: string) => void;
}

function ToolCard({
  tool,
  onCopy,
}: {
  tool: ToolDirectoryEntry;
  onCopy: (label: string, text: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedField, setCopiedField] = useState<'install' | 'usage' | null>(null);

  const handleCopy = (kind: 'install' | 'usage', text: string) => {
    onCopy(`${tool.name} (${kind})`, text);
    setCopiedField(kind);
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  return (
    <article className="rounded-lg border border-zinc-800 bg-[#111113] hover:border-zinc-700 transition-colors overflow-hidden flex flex-col justify-between">
      <div>
        {tool.imageUrl && !imgFailed && (
          <div className="h-36 w-full bg-[#09090B] border-b border-zinc-800/90 overflow-hidden flex items-center justify-center p-2">
            <img
              src={tool.imageUrl}
              alt={tool.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="max-h-full max-w-full object-contain rounded"
            />
          </div>
        )}

        <div className="p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-zinc-100 leading-snug">
              {tool.name}
            </h3>
            <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono-code text-[10px] text-zinc-300 shrink-0">
              {tool.category}
            </span>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
            {tool.description}
          </p>

          {tool.usageExample && (
            <div className="rounded-md border border-zinc-800/90 bg-[#09090B] overflow-hidden">
              <div className="px-2.5 py-1 border-b border-zinc-800/80 flex items-center justify-between font-mono-code text-[10px] text-zinc-500">
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <TerminalWindow size={11} />
                  <span>CLI Usage</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('usage', tool.usageExample)}
                  className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                >
                  {copiedField === 'usage' ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>{copiedField === 'usage' ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
              <pre className="px-2.5 py-2 overflow-x-auto font-mono-code text-[11px] text-zinc-200 whitespace-pre">
                <code>{tool.usageExample}</code>
              </pre>
            </div>
          )}

          {tool.installCmd && (
            <div className="flex items-center justify-between gap-2 rounded-md border border-zinc-800/70 bg-[#0C0C0E] px-2.5 py-1.5 font-mono-code text-[10px] text-zinc-400">
              <span className="truncate">$ {tool.installCmd}</span>
              <button
                type="button"
                onClick={() => handleCopy('install', tool.installCmd)}
                className="text-zinc-400 hover:text-zinc-100 shrink-0 cursor-pointer"
                title="Salin perintah install"
              >
                {copiedField === 'install' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-2.5 border-t border-zinc-800/80 bg-[#0C0C0E]/60 flex items-center justify-between gap-2 font-mono-code text-[11px]">
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          {tool.tags.slice(0, 2).map((tg) => (
            <span key={tg} className="text-[10px] text-zinc-500 truncate">
              #{tg}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {tool.officialUrl && (
            <a
              href={tool.officialUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1 text-zinc-200 transition-colors"
            >
              <span>Buka Tool</span>
              <ArrowSquareOut size={11} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ToolsDirectoryHub({ bundle, loading, onNotify }: ToolsDirectoryHubProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [onlyCli, setOnlyCli] = useState(false);

  const tools = bundle?.tools ?? [];
  const categories = bundle?.categories ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) => {
      if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
      if (onlyCli && !t.usageExample) return false;
      if (!q) return true;
      const hay = `${t.name} ${t.category} ${t.description} ${t.tags.join(' ')} ${t.usageExample} ${t.installCmd}`.toLowerCase();
      return hay.includes(q);
    });
  }, [tools, selectedCategory, onlyCli, query]);

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} disalin ke clipboard`);
    } catch {
      // ignore
    }
  };

  return (
    <section className="pt-8 pb-20 mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-800/90">
        <div className="space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-[#111113] px-2.5 py-1 font-mono-code text-[11px] text-zinc-300">
            <Wrench size={12} weight="light" className="text-emerald-400" />
            <span>SECURITY &amp; BUG BOUNTY ARSENAL</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
            Direktori Tools Pentest, Bug Bounty &amp; CTF
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Kumpulan {bundle?.totalTools ?? tools.length} tools unggulan untuk Recon, Fuzzing,
            Vulnerability Scanning, Web Proxy, Eksploitasi, Mobile Reverse, dan Web3 — lengkap
            dengan perintah instalasi &amp; contoh CLI siap salin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs shrink-0">
          <span className="rounded border border-zinc-800 bg-[#111113] px-3 py-1.5 text-zinc-300">
            Total Tools:{' '}
            <strong className="text-zinc-100">{bundle?.totalTools ?? tools.length}</strong>
          </span>
          <span className="rounded border border-zinc-800 bg-[#111113] px-3 py-1.5 text-zinc-300">
            Kategori: <strong className="text-emerald-400">{categories.length}</strong>
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={15}
              weight="light"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari tools (Burp, Nuclei, Subfinder, ffuf, Ghidra, Pwntools, Slither)..."
              className="w-full rounded-md border border-zinc-800 bg-[#09090B] pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyCli((v) => !v)}
            className={`rounded-md border px-3 py-2 font-mono-code text-[11px] transition-colors cursor-pointer shrink-0 ${
              onlyCli
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Ada Contoh CLI ({tools.filter((t) => t.usageExample).length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`rounded px-2.5 py-1 font-mono-code text-[11px] border cursor-pointer ${
              selectedCategory === 'All'
                ? 'border-zinc-200 bg-zinc-100 text-zinc-950 font-semibold'
                : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Semua ({tools.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => setSelectedCategory(c.name)}
              className={`rounded px-2.5 py-1 font-mono-code text-[11px] border cursor-pointer ${
                selectedCategory === c.name
                  ? 'border-zinc-200 bg-zinc-100 text-zinc-950 font-semibold'
                  : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {c.name} ({c.count})
            </button>
          ))}
        </div>
      </div>

      {/* Tools Grid */}
      {loading ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-12 text-center font-mono-code text-xs text-zinc-400">
          MEMUAT DIREKTORI TOOLS KEAMANAN...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-12 text-center text-sm text-zinc-400">
          Tidak ada tool yang cocok dengan pencarian Anda.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onCopy={handleCopy} />
          ))}
        </div>
      )}
    </section>
  );
}

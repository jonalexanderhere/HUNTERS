import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Check,
  Copy,
  Globe,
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

type ToolSort = 'featured' | 'name' | 'source';

const PAGE_SIZE = 36;

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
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
  const domain = extractDomain(tool.officialUrl);

  const handleCopy = (kind: 'install' | 'usage', text: string) => {
    onCopy(`${tool.name} (${kind})`, text);
    setCopiedField(kind);
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  return (
    <article className="modern-panel modern-card rounded-xl overflow-hidden flex flex-col justify-between">
      <div>
        {tool.imageUrl && !imgFailed && (
          <div className="h-32 w-full bg-[#09090B] border-b border-white/[0.07] overflow-hidden flex items-center justify-center p-2.5">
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

        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <h3 className="font-display text-base font-semibold text-zinc-100 leading-snug truncate">
                {tool.name}
              </h3>
              {domain && (
                <span className="mt-0.5 inline-flex items-center gap-1 font-mono-code text-[10px] text-zinc-500 truncate max-w-full">
                  <Globe size={10} />
                  <span className="truncate">{domain}</span>
                </span>
              )}
            </div>
            <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono-code text-[10px] text-zinc-300 shrink-0">
              {tool.category}
            </span>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
            {tool.description}
          </p>

          {tool.usageExample && (
            <div className="rounded-lg border border-emerald-500/20 bg-[#08080A] overflow-hidden">
              <div className="px-2.5 py-1.5 border-b border-white/[0.06] flex items-center justify-between font-mono-code text-[10px] text-zinc-500">
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <TerminalWindow size={11} />
                  <span>CLI Quickstart</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('usage', tool.usageExample)}
                  className="inline-flex items-center gap-1 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {copiedField === 'usage' ? (
                    <Check size={11} className="text-emerald-400" />
                  ) : (
                    <Copy size={11} />
                  )}
                  <span>{copiedField === 'usage' ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
              <pre className="px-2.5 py-2 overflow-x-auto font-mono-code text-[11px] text-zinc-200 whitespace-pre">
                <code>{tool.usageExample}</code>
              </pre>
            </div>
          )}

          {tool.installCmd && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#0B0B0E] px-2.5 py-1.5 font-mono-code text-[10px] text-zinc-400">
              <span className="truncate">$ {tool.installCmd}</span>
              <button
                type="button"
                onClick={() => handleCopy('install', tool.installCmd)}
                className="text-zinc-400 hover:text-white shrink-0 cursor-pointer"
                title="Salin perintah install"
              >
                {copiedField === 'install' ? (
                  <Check size={12} className="text-emerald-400" />
                ) : (
                  <Copy size={12} />
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-5 py-2.5 border-t border-white/[0.06] bg-white/[0.015] flex items-center justify-between gap-2 font-mono-code text-[11px]">
        <span className="text-[10px] text-zinc-500 truncate">{tool.source}</span>

        {tool.officialUrl && (
          <a
            href={tool.officialUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] px-2.5 py-1 text-zinc-200 hover:text-white transition-colors shrink-0"
          >
            <span>Buka Tool</span>
            <ArrowSquareOut size={11} />
          </a>
        )}
      </div>
    </article>
  );
}

export function ToolsDirectoryHub({ bundle, loading, onNotify }: ToolsDirectoryHubProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSource, setSelectedSource] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [onlyCli, setOnlyCli] = useState(false);
  const [sortBy, setSortBy] = useState<ToolSort>('featured');
  const [page, setPage] = useState(1);

  const tools = bundle?.tools ?? [];
  const categories = bundle?.categories ?? [];
  const sources = bundle?.sources ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tools.filter((t) => {
      if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
      if (selectedSource !== 'All' && t.source !== selectedSource) return false;
      if (onlyCli && !t.usageExample) return false;
      if (!q) return true;
      const hay = `${t.name} ${t.category} ${t.source} ${t.description} ${t.tags.join(' ')} ${t.usageExample} ${t.installCmd} ${t.officialUrl}`.toLowerCase();
      return hay.includes(q);
    });

    const sorted = [...list];
    if (sortBy === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'source') {
      sorted.sort((a, b) => a.source.localeCompare(b.source) || a.name.localeCompare(b.name));
    }
    return sorted;
  }, [tools, selectedCategory, selectedSource, onlyCli, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageTools = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const pageNumbers = useMemo(() => {
    const nums: number[] = [];
    const start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, safePage + 2);
    for (let i = start; i <= end; i++) nums.push(i);
    return nums;
  }, [safePage, totalPages]);

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} disalin ke clipboard`);
    } catch {
      // ignore
    }
  };

  return (
    <section className="pb-20 space-y-6">
      {/* Modern Hero Banner */}
      <div className="border-b border-white/[0.07] bg-dot-grid hero-horizon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono-code text-[11px] text-sky-300">
              <Wrench size={12} weight="light" />
              <span>SECURITY, PENTEST, OSINT &amp; CTF ARSENAL</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Direktori {(bundle?.totalTools ?? tools.length).toLocaleString('id-ID')} Security Tools
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Agregasi terdeduplikasi lintas BugBountyDirectory, Awesome-BugBounty, Awesome-Pentest,
              Awesome-CTF, Awesome-OSINT, Awesome-Web-Security, Awesome-Malware &amp; Curated CLI
              Arsenal.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 font-mono-code shrink-0">
            <div className="modern-panel rounded-lg px-3.5 py-2.5">
              <span className="text-[10px] uppercase text-zinc-500 block">Tools Unik</span>
              <strong className="text-lg text-white tabular-nums">
                {(bundle?.totalTools ?? tools.length).toLocaleString('id-ID')}
              </strong>
            </div>
            <div className="modern-panel rounded-lg px-3.5 py-2.5">
              <span className="text-[10px] uppercase text-zinc-500 block">Kategori</span>
              <strong className="text-lg text-sky-300 tabular-nums">{categories.length}</strong>
            </div>
            <div className="modern-panel rounded-lg px-3.5 py-2.5">
              <span className="text-[10px] uppercase text-zinc-500 block">CLI Ready</span>
              <strong className="text-lg text-emerald-400 tabular-nums">
                {bundle?.cliToolsCount ?? tools.filter((t) => t.usageExample).length}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        {/* Filter Toolbar */}
        <div className="modern-panel rounded-xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1">
              <MagnifyingGlass
                size={15}
                weight="light"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari dari 3.100+ tools (Burp, Nuclei, Subfinder, ffuf, Ghidra, Pwntools, OSINT, Malware)..."
                className="w-full rounded-lg border border-white/[0.09] bg-[#09090B] pl-10 pr-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-sky-500/50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setOnlyCli((v) => !v);
                  setPage(1);
                }}
                className={`rounded-lg border px-3 py-2 font-mono-code text-[11px] transition-colors cursor-pointer ${
                  onlyCli
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/[0.09] bg-white/[0.03] text-zinc-400 hover:text-zinc-100'
                }`}
              >
                CLI Quickstart ({tools.filter((t) => t.usageExample).length})
              </button>

              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as ToolSort);
                  setPage(1);
                }}
                className="rounded-lg border border-white/[0.09] bg-[#09090B] px-3 py-2 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
              >
                <option value="featured">Urut: CLI &amp; Unggulan</option>
                <option value="name">Nama (A–Z)</option>
                <option value="source">Berdasarkan Sumber</option>
              </select>
            </div>
          </div>

          {/* Category Rail */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setPage(1);
              }}
              className={`rounded-lg px-2.5 py-1.5 font-mono-code text-[11px] border transition-colors cursor-pointer ${
                selectedCategory === 'All'
                  ? 'border-white/30 bg-white text-zinc-950 font-semibold'
                  : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Semua ({tools.length.toLocaleString('id-ID')})
            </button>
            {categories.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setSelectedCategory(c.name);
                  setPage(1);
                }}
                className={`rounded-lg px-2.5 py-1.5 font-mono-code text-[11px] border transition-colors cursor-pointer ${
                  selectedCategory === c.name
                    ? 'border-white/30 bg-white text-zinc-950 font-semibold'
                    : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {c.name} <span className="opacity-70">({c.count})</span>
              </button>
            ))}
          </div>

          {/* Source Filter Strip */}
          {sources.length > 0 && (
            <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-1.5 font-mono-code text-[10px]">
              <span className="text-zinc-500 uppercase mr-1">Sumber:</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedSource('All');
                  setPage(1);
                }}
                className={`rounded px-2 py-1 border cursor-pointer ${
                  selectedSource === 'All'
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                    : 'border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Semua
              </button>
              {sources.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => {
                    setSelectedSource(selectedSource === s.name ? 'All' : s.name);
                    setPage(1);
                  }}
                  className={`rounded px-2 py-1 border cursor-pointer ${
                    selectedSource === s.name
                      ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                      : 'border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {s.name} ({s.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tools Grid */}
        {loading ? (
          <div className="modern-panel rounded-xl p-14 text-center font-mono-code text-xs text-zinc-400">
            MEMUAT DIREKTORI RIBUAN TOOLS KEAMANAN...
          </div>
        ) : pageTools.length === 0 ? (
          <div className="modern-panel rounded-xl p-14 text-center space-y-3">
            <p className="text-sm text-zinc-400">Tidak ada tool yang cocok dengan filter saat ini.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('All');
                setSelectedSource('All');
                setOnlyCli(false);
                setPage(1);
              }}
              className="rounded-lg border border-white/[0.12] bg-white/[0.05] px-3.5 py-1.5 font-mono-code text-xs text-zinc-200 cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pageTools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} onCopy={handleCopy} />
              ))}
            </div>

            {/* Pagination Bar */}
            <div className="modern-panel rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono-code text-xs text-zinc-400">
              <span>
                Menampilkan{' '}
                <strong className="text-white">
                  {((safePage - 1) * PAGE_SIZE + 1).toLocaleString('id-ID')}–
                  {Math.min(safePage * PAGE_SIZE, filtered.length).toLocaleString('id-ID')}
                </strong>{' '}
                dari{' '}
                <strong className="text-white">{filtered.length.toLocaleString('id-ID')}</strong>{' '}
                tools
              </span>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 180, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowLeft size={12} />
                    <span>Prev</span>
                  </button>

                  {pageNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        setPage(num);
                        window.scrollTo({ top: 180, behavior: 'smooth' });
                      }}
                      className={`min-w-8 h-7 px-2 rounded-lg text-xs transition-colors cursor-pointer ${
                        num === safePage
                          ? 'bg-white text-zinc-950 font-semibold'
                          : 'border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {num}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 180, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                  >
                    <span>Next</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

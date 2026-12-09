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

function cleanToolDescription(raw: string): string {
  if (!raw) return '';
  let s = raw
    .replace(/Use this tool only on systems you own or have explicit permission to test\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Deduplicate repeated first sentence if scraped twice
  const parts = s.split(/(?<=[.!?])\s+/);
  const seen = new Set<string>();
  const uniq: string[] = [];
  for (const p of parts) {
    const k = p.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 40);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    uniq.push(p);
  }
  s = uniq.join(' ').trim();
  return s || raw.trim();
}

function ToolCard({
  tool,
  onCopy,
}: {
  tool: ToolDirectoryEntry;
  onCopy: (label: string, text: string) => void;
}) {
  const [copiedField, setCopiedField] = useState<'install' | 'usage' | null>(null);
  const domain = extractDomain(tool.officialUrl);
  const desc = cleanToolDescription(tool.description);

  const handleCopy = (kind: 'install' | 'usage', text: string) => {
    onCopy(`${tool.name} (${kind})`, text);
    setCopiedField(kind);
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  return (
    <article className="rounded-xl border border-white/[0.075] bg-[#101014] hover:border-white/[0.16] p-5 flex flex-col justify-between gap-4 transition-colors">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-medium text-zinc-100 leading-snug truncate">
              {tool.name}
            </h3>
            {domain && (
              <span className="mt-0.5 inline-flex items-center gap-1 font-mono-code text-[11px] text-zinc-500 truncate max-w-full">
                <Globe size={11} weight="light" className="shrink-0" />
                <span className="truncate">{domain}</span>
              </span>
            )}
          </div>
          <span className="rounded-md border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono-code text-[10px] text-zinc-300 shrink-0">
            {tool.category}
          </span>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">{desc}</p>

        {tool.usageExample && (
          <div className="rounded-lg border border-white/[0.08] bg-[#09090B] overflow-hidden">
            <div className="px-3 py-1.5 border-b border-white/[0.06] flex items-center justify-between font-mono-code text-[10px] text-zinc-500">
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <TerminalWindow size={11} weight="light" />
                <span>CLI Quickstart</span>
              </span>
              <button
                type="button"
                onClick={() => handleCopy('usage', tool.usageExample)}
                className="inline-flex items-center gap-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                {copiedField === 'usage' ? (
                  <Check size={11} weight="light" className="text-emerald-400" />
                ) : (
                  <Copy size={11} weight="light" />
                )}
                <span>{copiedField === 'usage' ? 'Tersalin' : 'Salin'}</span>
              </button>
            </div>
            <pre className="px-3 py-2.5 font-mono-code text-[11px] leading-relaxed text-zinc-200 whitespace-pre-wrap break-all">
              <code>{tool.usageExample}</code>
            </pre>
          </div>
        )}

        {tool.installCmd && (
          <div className="flex items-start justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#09090B] px-3 py-2 font-mono-code text-[11px] text-zinc-400">
            <code className="break-all leading-relaxed">$ {tool.installCmd}</code>
            <button
              type="button"
              onClick={() => handleCopy('install', tool.installCmd)}
              className="text-zinc-400 hover:text-white shrink-0 mt-0.5 cursor-pointer"
              title="Salin perintah install"
            >
              {copiedField === 'install' ? (
                <Check size={12} weight="light" className="text-emerald-400" />
              ) : (
                <Copy size={12} weight="light" />
              )}
            </button>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3 font-mono-code text-[11px]">
        <span className="text-[10px] text-zinc-500 truncate min-w-0">{tool.source}</span>

        {tool.officialUrl && (
          <a
            href={tool.officialUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-zinc-300 hover:text-white transition-colors shrink-0"
          >
            <span>Buka Tool</span>
            <ArrowSquareOut size={12} weight="light" />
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
    <section className="pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
        {/* Clean Compact Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white">
              Security &amp; Pentest Tools
            </h1>
            <p className="font-mono-code text-xs text-zinc-400">
              <span className="text-zinc-100">
                {(bundle?.totalTools ?? tools.length).toLocaleString('id-ID')}
              </span>{' '}
              tools unik · {categories.length} kategori ·{' '}
              <span className="text-emerald-400">
                {bundle?.cliToolsCount ?? tools.filter((t) => t.usageExample).length}
              </span>{' '}
              dengan CLI Quickstart
            </p>
          </div>
        </div>

        {/* Clean Single-Row Filter Bar (No 5-row pill wall!) */}
        <div className="rounded-xl border border-white/[0.075] bg-[#101014] p-3 flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={15}
              weight="light"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari tool (Burp, Nuclei, Subfinder, ffuf, Ghidra, OSINT)..."
              className="w-full rounded-lg border border-white/[0.08] bg-[#09090B] pl-9 pr-3 py-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-white/[0.2]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Filter Kategori Tool"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 py-2 font-mono-code text-xs text-zinc-200 focus:outline-none cursor-pointer max-w-[190px]"
            >
              <option value="All">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.count.toLocaleString('id-ID')})
                </option>
              ))}
            </select>

            {sources.length > 0 && (
              <select
                aria-label="Filter Sumber Tool"
                value={selectedSource}
                onChange={(e) => {
                  setSelectedSource(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 py-2 font-mono-code text-xs text-zinc-200 focus:outline-none cursor-pointer max-w-[180px]"
              >
                <option value="All">Semua Sumber</option>
                {sources.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} ({s.count.toLocaleString('id-ID')})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => {
                setOnlyCli((v) => !v);
                setPage(1);
              }}
              className={`rounded-lg border px-3 py-2 font-mono-code text-xs transition-colors cursor-pointer ${
                onlyCli
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                  : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-zinc-100'
              }`}
            >
              CLI Ready
            </button>

            <select
              aria-label="Urutkan Tools"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as ToolSort);
                setPage(1);
              }}
              className="rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 py-2 font-mono-code text-xs text-zinc-200 focus:outline-none cursor-pointer"
            >
              <option value="featured">Unggulan</option>
              <option value="name">Nama A–Z</option>
              <option value="source">Sumber</option>
            </select>
          </div>
        </div>

        {/* Clean 3-Column Uniform Grid */}
        {loading ? (
          <div className="rounded-xl border border-white/[0.075] bg-[#101014] p-14 text-center font-mono-code text-xs text-zinc-400">
            MEMUAT DIREKTORI TOOLS...
          </div>
        ) : pageTools.length === 0 ? (
          <div className="rounded-xl border border-white/[0.075] bg-[#101014] p-14 text-center space-y-3">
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

            <div className="rounded-xl border border-white/[0.075] bg-[#101014] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono-code text-xs text-zinc-400">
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
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowLeft size={12} weight="light" />
                    <span>Prev</span>
                  </button>
                  {pageNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        setPage(num);
                        window.scrollTo({ top: 120, behavior: 'smooth' });
                      }}
                      className={`rounded-lg px-2.5 py-1 border cursor-pointer ${
                        num === safePage
                          ? 'border-white/20 bg-white text-zinc-950 font-semibold'
                          : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-white'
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
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                  >
                    <span>Next</span>
                    <ArrowRight size={12} weight="light" />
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

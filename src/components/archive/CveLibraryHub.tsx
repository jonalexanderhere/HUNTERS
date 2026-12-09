import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Check,
  Code,
  Copy,
  Fire,
  MagnifyingGlass,
  ShieldWarning,
} from '@phosphor-icons/react';
import type { CveDetailEntry, CveLibraryBundle } from '../../types/archive';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';

interface CveLibraryHubProps {
  bundle: CveLibraryBundle | null;
  loading: boolean;
  embedded?: boolean;
  onNotify: (msg: string) => void;
}

type CveSort = 'priority' | 'epss' | 'cvss' | 'kev-date';

const PAGE_SIZE = 40;

function CopyCheckBtn({ code, onCopied }: { code: string; onCopied: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          onCopied();
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          // ignore
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] px-2.5 py-1 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
    >
      {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
      <span>{copied ? 'Tersalin' : 'Salin Check'}</span>
    </button>
  );
}

export function CveLibraryHub({
  bundle,
  loading,
  embedded = false,
  onNotify,
}: CveLibraryHubProps) {
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [onlyKev, setOnlyKev] = useState(false);
  const [onlyChecks, setOnlyChecks] = useState(false);
  const [onlyExploits, setOnlyExploits] = useState(false);
  const [onlyRansomware, setOnlyRansomware] = useState(false);
  const [sortBy, setSortBy] = useState<CveSort>('priority');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const cves = bundle?.cves ?? [];

  const filteredCves = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = cves.filter((c) => {
      if (severityFilter !== 'All' && c.severity.toLowerCase() !== severityFilter) return false;
      if (onlyKev && !c.isKev && !c.kevNote) return false;
      if (onlyChecks && (!c.checks || c.checks.length === 0)) return false;
      if (onlyExploits && (!c.exploits || c.exploits.length === 0)) return false;
      if (onlyRansomware && (c.ransomwareUse ?? '').toLowerCase() !== 'known') return false;
      if (!q) return true;
      const hay = `${c.id} ${c.title} ${c.vendor ?? ''} ${c.product ?? ''} ${c.meta} ${(c.cwes ?? []).join(' ')} ${c.description ?? ''}`.toLowerCase();
      return hay.includes(q);
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'epss') {
        return (b.epssScore ?? 0) - (a.epssScore ?? 0) || (b.cvssScore ?? 0) - (a.cvssScore ?? 0);
      }
      if (sortBy === 'cvss') {
        return (b.cvssScore ?? 0) - (a.cvssScore ?? 0) || (b.epssScore ?? 0) - (a.epssScore ?? 0);
      }
      if (sortBy === 'kev-date') {
        return (b.kevDateAdded ?? '').localeCompare(a.kevDateAdded ?? '') || (b.epssScore ?? 0) - (a.epssScore ?? 0);
      }
      const aRich = (a.checks?.length ? 2 : 0) + (a.exploits?.length ? 1 : 0);
      const bRich = (b.checks?.length ? 2 : 0) + (b.exploits?.length ? 1 : 0);
      if (aRich !== bRich) return bRich - aRich;
      return (b.kevDateAdded ?? '').localeCompare(a.kevDateAdded ?? '') || (b.epssScore ?? 0) - (a.epssScore ?? 0);
    });
    return sorted;
  }, [cves, query, severityFilter, onlyKev, onlyChecks, onlyExploits, onlyRansomware, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCves.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageCves = filteredCves.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeCve: CveDetailEntry | null = useMemo(() => {
    if (selectedId) {
      const found = filteredCves.find((c) => c.id === selectedId) ?? cves.find((c) => c.id === selectedId);
      if (found) return found;
    }
    return pageCves[0] ?? filteredCves[0] ?? null;
  }, [cves, filteredCves, pageCves, selectedId]);

  return (
    <div className={embedded ? 'space-y-6' : 'pt-28 pb-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8'}>
      {!embedded && (
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <Eyebrow tone="crimson">
              <Fire size={12} className="text-rose-400" />
              ADVANCED CVE INTELLIGENCE
            </Eyebrow>
            <Eyebrow tone="emerald">CISA KEV · FIRST EPSS · DETECTION CHECKS</Eyebrow>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F4F4F0]">
            Intelijen CVE, EPSS, KEV &amp; Eksploit Publik
          </h1>
          <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-3xl leading-relaxed">
            Database terpadu CISA KEV, skor probabilitas eksploitasi FIRST.org EPSS, CVSS, CWE,
            dampak, mitigasi, detection check, serta referensi eksploit publik.
          </p>
        </div>
      )}

      {/* Global CVE Telemetry */}
      {bundle && bundle.facts.length > 0 && (
        <BezelCard innerClassName="p-4 sm:p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {bundle.facts.map((fact, idx) => (
              <div key={idx} className="space-y-0.5">
                <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                  {fact.value}
                </p>
                <p className="font-mono-code text-[11px] text-zinc-400">{fact.label}</p>
              </div>
            ))}
          </div>
        </BezelCard>
      )}

      {/* Top Products */}
      {bundle && bundle.topProducts.length > 0 && (
        <div>
          <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2.5">
            VENDOR &amp; PRODUK TERATAS
          </p>
          <div className="flex flex-wrap gap-1.5">
            {bundle.topProducts.map((tp) => (
              <button
                key={tp.product}
                type="button"
                onClick={() => {
                  setQuery(tp.product);
                  setPage(1);
                }}
                className="rounded-md bg-white/[0.04] hover:bg-white/[0.09] ring-1 ring-white/[0.08] px-2.5 py-1 font-mono-code text-[11px] text-zinc-300 cursor-pointer"
              >
                {tp.product} <span className="text-rose-300">({tp.checks})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filter & Sort Controls */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari CVE-2026-..., vendor (Microsoft, Fortinet, Cisco), CWE, atau deskripsi..."
              className="w-full rounded-md border border-zinc-800 bg-[#09090B] pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOnlyKev((v) => !v);
                setPage(1);
              }}
              className={`rounded-md border px-2.5 py-1.5 font-mono-code text-[11px] cursor-pointer ${
                onlyKev
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              CISA KEV
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyChecks((v) => !v);
                setPage(1);
              }}
              className={`rounded-md border px-2.5 py-1.5 font-mono-code text-[11px] cursor-pointer ${
                onlyChecks
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Detection Check
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyExploits((v) => !v);
                setPage(1);
              }}
              className={`rounded-md border px-2.5 py-1.5 font-mono-code text-[11px] cursor-pointer ${
                onlyExploits
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Public Exploit
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyRansomware((v) => !v);
                setPage(1);
              }}
              className={`rounded-md border px-2.5 py-1.5 font-mono-code text-[11px] cursor-pointer ${
                onlyRansomware
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Ransomware
            </button>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as CveSort);
                setPage(1);
              }}
              className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
            >
              <option value="priority">Urut: Check &amp; KEV Prioritas</option>
              <option value="epss">EPSS Tertinggi</option>
              <option value="cvss">CVSS Tertinggi</option>
              <option value="kev-date">KEV Terbaru</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => {
                setSeverityFilter(sev);
                setPage(1);
              }}
              className={`rounded px-2.5 py-1 font-mono-code text-[11px] uppercase border cursor-pointer ${
                severityFilter === sev
                  ? 'border-zinc-200 bg-zinc-100 text-zinc-950 font-semibold'
                  : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {sev === 'All' ? 'Semua Severity' : sev}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail CVE Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <div className="rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center justify-between font-mono-code text-[11px] text-zinc-400">
              <span>{filteredCves.length.toLocaleString('id-ID')} CVE terindeks</span>
              <span>
                Hal {safePage}/{totalPages}
              </span>
            </div>

            {loading ? (
              <p className="py-12 text-center font-mono-code text-xs text-zinc-400">
                MEMUAT DATA CVE...
              </p>
            ) : pageCves.length === 0 ? (
              <p className="py-12 text-center text-xs text-zinc-400">
                Tidak ada CVE yang cocok dengan filter.
              </p>
            ) : (
              <div className="max-h-[70vh] overflow-y-auto divide-y divide-zinc-800/75">
                {pageCves.map((cve) => {
                  const selected = activeCve?.id === cve.id;
                  return (
                    <button
                      key={cve.id}
                      type="button"
                      onClick={() => setSelectedId(cve.id)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        selected ? 'bg-rose-500/15' : 'hover:bg-zinc-900/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono-code text-xs font-semibold text-rose-300">
                          {cve.id}
                        </span>
                        <div className="flex flex-wrap items-center gap-1 font-mono-code text-[10px]">
                          {cve.isKev && (
                            <span className="rounded bg-rose-500/20 text-rose-200 px-1.5 py-0.5">
                              KEV
                            </span>
                          )}
                          {cve.cvss && (
                            <span className="rounded bg-amber-500/15 text-amber-200 px-1.5 py-0.5">
                              CVSS {cve.cvss}
                            </span>
                          )}
                          {cve.epss && (
                            <span className="rounded bg-emerald-500/15 text-emerald-300 px-1.5 py-0.5">
                              EPSS {cve.epss}
                            </span>
                          )}
                          {cve.checks && cve.checks.length > 0 && (
                            <span className="rounded bg-sky-500/15 text-sky-300 px-1.5 py-0.5">
                              Check
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-zinc-100 line-clamp-2">
                        {cve.title}
                      </p>
                      {(cve.vendor || cve.meta) && (
                        <p className="mt-1 font-mono-code text-[10px] text-zinc-500 truncate">
                          {[cve.vendor, cve.product].filter(Boolean).join(' · ') || cve.meta}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="px-4 py-2.5 border-t border-zinc-800 flex items-center justify-between font-mono-code text-xs">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                >
                  <ArrowLeft size={12} />
                  <span>Prev</span>
                </button>
                <span className="text-zinc-400">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                >
                  <span>Next</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-7 lg:sticky lg:top-20">
          {activeCve ? (
            <BezelCard innerClassName="p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/[0.07]">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Eyebrow tone="crimson">{activeCve.id}</Eyebrow>
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/30 px-2 py-0.5 font-mono-code text-[10px] uppercase">
                      <ShieldWarning size={12} />
                      {activeCve.severity}
                    </span>
                    {activeCve.cvss && <Eyebrow>CVSS {activeCve.cvss}</Eyebrow>}
                    {activeCve.epss && (
                      <Eyebrow tone="emerald">
                        EPSS {activeCve.epss}
                        {activeCve.epssPercentile ? ` (${activeCve.epssPercentile} pct)` : ''}
                      </Eyebrow>
                    )}
                    {activeCve.isKev && (
                      <span className="rounded-md bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/35 px-2 py-0.5 font-mono-code text-[10px] uppercase">
                        CISA KEV
                      </span>
                    )}
                    {(activeCve.ransomwareUse ?? '').toLowerCase() === 'known' && (
                      <span className="rounded-md bg-rose-600/25 text-rose-100 ring-1 ring-rose-500/45 px-2 py-0.5 font-mono-code text-[10px] uppercase">
                        Ransomware
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-zinc-100">
                    {activeCve.title}
                  </h2>
                  {(activeCve.vendor || activeCve.product || (activeCve.cwes && activeCve.cwes.length > 0)) && (
                    <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px] text-zinc-400">
                      {(activeCve.vendor || activeCve.product) && (
                        <span>
                          Vendor/Produk:{' '}
                          <strong className="text-zinc-200">
                            {[activeCve.vendor, activeCve.product].filter(Boolean).join(' / ')}
                          </strong>
                        </span>
                      )}
                      {activeCve.cwes?.map((cw) => (
                        <span
                          key={cw}
                          className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-300"
                        >
                          {cw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://hexbrainai.com/cve/${activeCve.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-3 py-1.5 text-xs text-zinc-200"
                  >
                    <span>HexBrain</span>
                    <ArrowSquareOut size={13} />
                  </a>
                  <a
                    href={`https://nvd.nist.gov/vuln/detail/${activeCve.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-3 py-1.5 text-xs text-zinc-200"
                  >
                    <span>NVD</span>
                    <ArrowSquareOut size={13} />
                  </a>
                </div>
              </div>

              {(activeCve.kevNote || activeCve.requiredAction) && (
                <div className="rounded-lg bg-rose-500/10 ring-1 ring-rose-500/30 px-4 py-3 text-xs sm:text-sm text-rose-200 space-y-1">
                  {activeCve.kevNote && <p>{activeCve.kevNote}</p>}
                  {activeCve.requiredAction && (
                    <p className="text-rose-100/90">
                      <strong className="font-mono-code text-[11px] uppercase mr-1.5">
                        Aksi CISA KEV:
                      </strong>
                      {activeCve.requiredAction}
                    </p>
                  )}
                  {(activeCve.kevDateAdded || activeCve.kevDueDate) && (
                    <p className="font-mono-code text-[11px] text-rose-300/80">
                      {activeCve.kevDateAdded ? `Ditambahkan KEV: ${activeCve.kevDateAdded}` : ''}{' '}
                      {activeCve.kevDueDate ? `· Batas Mitigasi: ${activeCve.kevDueDate}` : ''}
                    </p>
                  )}
                </div>
              )}

              {activeCve.description && (
                <p className="text-sm sm:text-[15px] leading-7 text-zinc-300">
                  {activeCve.description}
                </p>
              )}

              {(activeCve.impact || activeCve.fix) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeCve.impact && (
                    <div className="rounded-lg bg-white/[0.03] ring-1 ring-white/[0.08] p-4">
                      <p className="font-mono-code text-[10px] uppercase tracking-wider text-rose-300 mb-1.5">
                        IMPACT
                      </p>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {activeCve.impact}
                      </p>
                    </div>
                  )}
                  {activeCve.fix && (
                    <div className="rounded-lg bg-white/[0.03] ring-1 ring-white/[0.08] p-4">
                      <p className="font-mono-code text-[10px] uppercase tracking-wider text-emerald-300 mb-1.5">
                        REMEDIATION / FIX
                      </p>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {activeCve.fix}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeCve.checks && activeCve.checks.length > 0 && (
                <div className="space-y-3">
                  <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                    HOW TO CONFIRM IT (DETECTION CHECK)
                  </p>
                  {activeCve.checks.map((chk, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-[#060609] ring-1 ring-white/[0.1] overflow-hidden"
                    >
                      <div className="flex items-center justify-between px-3.5 py-2 bg-white/[0.03] border-b border-white/[0.07]">
                        <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] text-emerald-300 uppercase">
                          <Code size={13} />
                          {chk.language || 'CHECK'}
                        </span>
                        <CopyCheckBtn
                          code={chk.code}
                          onCopied={() =>
                            onNotify(`Detection check ${activeCve.id} disalin`)
                          }
                        />
                      </div>
                      <pre className="p-4 overflow-x-auto font-mono-code text-xs leading-6 text-zinc-100">
                        <code>{chk.code}</code>
                      </pre>
                    </div>
                  ))}
                </div>
              )}

              {activeCve.exploits && activeCve.exploits.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                  <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                    PUBLIC EXPLOIT INDEX ({activeCve.exploits.length})
                  </p>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {activeCve.exploits.map((ex, idx) => (
                      <a
                        key={idx}
                        href={ex.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 rounded-md bg-white/[0.03] hover:bg-white/[0.07] ring-1 ring-white/[0.07] px-3 py-2 text-xs text-zinc-200 transition-colors"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-mono-code text-[10px] text-rose-300 mr-2">
                            [{ex.source}]
                          </span>
                          <span>{ex.title}</span>
                        </div>
                        <ArrowSquareOut size={13} className="text-zinc-500 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {activeCve.references && activeCve.references.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                  <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                    ADVISORY &amp; REFERENCES ({activeCve.references.length})
                  </p>
                  <div className="flex flex-col gap-1 max-h-36 overflow-y-auto">
                    {activeCve.references.slice(0, 10).map((refUrl, idx) => (
                      <a
                        key={idx}
                        href={refUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono-code text-[11px] text-sky-400 hover:text-sky-300 truncate"
                      >
                        <ArrowSquareOut size={11} className="shrink-0" />
                        <span className="truncate">{refUrl}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </BezelCard>
          ) : (
            <BezelCard innerClassName="p-12 text-center text-sm text-zinc-400">
              Pilih entri CVE di sebelah kiri untuk melihat detail teknis &amp; detection check.
            </BezelCard>
          )}
        </div>
      </div>
    </div>
  );
}

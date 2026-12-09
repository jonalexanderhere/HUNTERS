import { useMemo, useState } from 'react';
import {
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
      className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/[0.1] px-2.5 py-1 font-mono-code text-[11px] text-zinc-200 cursor-pointer"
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
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const cves = bundle?.cves ?? [];

  const filteredCves = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cves;
    return cves.filter((c) =>
      `${c.id} ${c.title} ${c.meta} ${c.description ?? ''}`.toLowerCase().includes(q)
    );
  }, [cves, query]);

  const activeCve: CveDetailEntry | null = useMemo(() => {
    if (selectedId) {
      const found = cves.find((c) => c.id === selectedId);
      if (found) return found;
    }
    return filteredCves[0] ?? null;
  }, [cves, filteredCves, selectedId]);

  return (
    <div className={embedded ? 'space-y-8' : 'pt-28 pb-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10'}>
      {!embedded && (
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <Eyebrow tone="crimson">
              <Fire size={12} className="text-rose-400" />
              THE CVE LIBRARY &amp; DETECTION CHECKS
            </Eyebrow>
            <Eyebrow tone="emerald">CISA KEV · EPSS · NUCLEI CHECKS</Eyebrow>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F4F4F0]">
            Perpustakaan CVE, Request Verifikasi &amp; Eksploit Publik
          </h1>
          <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-3xl leading-relaxed">
            Kerentanan CVE pada produk nyata yang aktif dieksploitasi di lapangan, dilengkapi
            skor CVSS, probabilitas eksploitasi EPSS 30 hari, dampak, langkah mitigasi,
            request verifikasi, serta indeks PoC publik (Metasploit, Exploit-DB, GitHub).
          </p>
        </div>
      )}

      {/* Global CVE Telemetry */}
      {bundle && bundle.facts.length > 0 && (
        <BezelCard innerClassName="p-5 sm:p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
            {bundle.facts.map((fact, idx) => (
              <div key={idx} className="space-y-1">
                <p className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                  {fact.value}
                </p>
                <p className="font-mono-code text-[11px] text-zinc-400">{fact.label}</p>
              </div>
            ))}
          </div>
        </BezelCard>
      )}

      {/* Top Products with Checks */}
      {bundle && bundle.topProducts.length > 0 && (
        <div>
          <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-3">
            PRODUK DENGAN DETECTION CHECK TERBANYAK
          </p>
          <div className="flex flex-wrap gap-2">
            {bundle.topProducts.map((tp) => (
              <button
                key={tp.product}
                type="button"
                onClick={() => setQuery(tp.product)}
                className="rounded-full bg-white/[0.04] hover:bg-white/[0.09] ring-1 ring-white/[0.08] px-3 py-1 font-mono-code text-xs text-zinc-300 cursor-pointer"
              >
                {tp.product} <span className="text-rose-300">({tp.checks})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Master-Detail CVE Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          <BezelCard innerClassName="p-4 space-y-3">
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari ID CVE atau nama produk (GitLab, OpenSSL, PHP)..."
                className="w-full rounded-xl bg-white/[0.04] ring-1 ring-white/[0.08] pl-9.5 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-rose-500/40"
              />
            </div>

            {loading ? (
              <p className="py-12 text-center font-mono-code text-xs text-zinc-400 animate-pulse">
                MEMUAT DATA CVE...
              </p>
            ) : (
              <div className="max-h-[72vh] overflow-y-auto divide-y divide-white/[0.05] pr-1">
                {filteredCves.map((cve) => {
                  const selected = activeCve?.id === cve.id;
                  return (
                    <button
                      key={cve.id}
                      type="button"
                      onClick={() => setSelectedId(cve.id)}
                      className={`w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
                        selected ? 'bg-rose-500/15 ring-1 ring-rose-500/35' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono-code text-xs font-semibold text-rose-300">
                          {cve.id}
                        </span>
                        <div className="flex items-center gap-1.5 font-mono-code text-[10px]">
                          {cve.cvss && (
                            <span className="rounded bg-amber-500/15 text-amber-200 px-1.5 py-0.5">
                              CVSS {cve.cvss}
                            </span>
                          )}
                          {cve.epss && (
                            <span className="rounded bg-rose-500/15 text-rose-200 px-1.5 py-0.5">
                              {cve.epss} EPSS
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-zinc-100 line-clamp-2">
                        {cve.title}
                      </p>
                      {cve.meta && (
                        <p className="mt-1 font-mono-code text-[10px] text-zinc-500 truncate">
                          {cve.meta}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </BezelCard>
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-7">
          {activeCve ? (
            <BezelCard innerClassName="p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/[0.07]">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Eyebrow tone="crimson">{activeCve.id}</Eyebrow>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/30 px-2.5 py-0.5 font-mono-code text-[10px] uppercase">
                      <ShieldWarning size={12} />
                      {activeCve.severity}
                    </span>
                    {activeCve.cvss && <Eyebrow>CVSS {activeCve.cvss}</Eyebrow>}
                    {activeCve.epss && <Eyebrow tone="emerald">EPSS {activeCve.epss}</Eyebrow>}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-zinc-100">
                    {activeCve.title}
                  </h2>
                </div>

                <a
                  href={`https://hexbrainai.com/cve/${activeCve.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-3.5 py-1.5 text-xs text-zinc-200"
                >
                  <span>HexBrain CVE</span>
                  <ArrowSquareOut size={13} />
                </a>
              </div>

              {activeCve.kevNote && (
                <div className="rounded-2xl bg-rose-500/12 ring-1 ring-rose-500/30 px-4 py-3 text-xs sm:text-sm text-rose-200">
                  {activeCve.kevNote}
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
                    <div className="rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08] p-4">
                      <p className="font-mono-code text-[10px] uppercase tracking-wider text-rose-300 mb-1.5">
                        IMPACT
                      </p>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {activeCve.impact}
                      </p>
                    </div>
                  )}
                  {activeCve.fix && (
                    <div className="rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08] p-4">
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
                      className="rounded-2xl bg-[#060609] ring-1 ring-white/[0.1] overflow-hidden"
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
                        className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] ring-1 ring-white/[0.07] px-3 py-2 text-xs text-zinc-200 transition-colors"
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

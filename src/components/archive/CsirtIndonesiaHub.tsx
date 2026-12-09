import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Certificate,
  Check,
  Copy,
  EnvelopeSimple,
  FileText,
  Key,
  MagnifyingGlass,
  ShieldCheck,
} from '@phosphor-icons/react';
import type { CsirtIndonesiaBundle, CsirtIndonesiaEntry } from '../../types/archive';

interface CsirtIndonesiaHubProps {
  bundle: CsirtIndonesiaBundle | null;
  loading: boolean;
  onNotify: (msg: string) => void;
}

const PAGE_SIZE = 30;

function buildDisclosureMailto(item: CsirtIndonesiaEntry): string {
  if (!item.email) return '';
  const subject = `[Vulnerability Report] Temuan Kerentanan Keamanan pada ${item.domain}`;
  const body = [
    `Yth. Tim ${item.name},`,
    '',
    `Saya ingin melaporkan temuan celah keamanan (Responsible Disclosure) pada aset elektronik ${item.domain}.`,
    '',
    '1. Jenis Kerentanan: [XSS / IDOR / SQLi / Misconfiguration / dll]',
    `2. URL / Endpoint Terdampak: https://${item.domain}/...`,
    '3. Langkah Reproduksi (PoC):',
    '   - ...',
    '4. Dampak Keamanan:',
    '   - ...',
    '5. Saran Mitigasi:',
    '   - ...',
    '',
    'Laporan ini dikirim secara etis untuk membantu pengamanan sistem tanpa mengeksploitasi data pengguna.',
    'Terima kasih atas perhatian dan kerja samanya.',
  ].join('\n');
  return `mailto:${item.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function cleanCsirtText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function CsirtIndonesiaHub({ bundle, loading, onNotify }: CsirtIndonesiaHubProps) {
  const [selectedSector, setSelectedSector] = useState<string>('All');
  const [onlyCert, setOnlyCert] = useState(false);
  const [onlyEmail, setOnlyEmail] = useState(false);
  const [onlyPgp, setOnlyPgp] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const items = bundle?.items ?? [];
  const sectors = bundle?.sectors ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((c) => {
      if (selectedSector !== 'All' && c.sector !== selectedSector) return false;
      if (onlyCert && !c.hasCertificate) return false;
      if (onlyEmail && !c.email) return false;
      if (onlyPgp && !c.pgpKeyUrl) return false;
      if (!q) return true;
      const hay = `${c.name} ${c.domain} ${c.sector} ${c.email} ${c.emails.join(' ')} ${c.appreciation} ${c.notes}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, selectedSector, onlyCert, onlyEmail, onlyPgp, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const copyEmail = async (id: string, email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedId(id);
      onNotify(`Email ${email} disalin`);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Single-Row Filter Bar (No nested duplicate hero!) */}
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
            placeholder="Cari instansi, domain (.go.id / .ac.id), atau email CSIRT..."
            className="w-full rounded-lg border border-white/[0.08] bg-[#09090B] pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-white/[0.2]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Filter Sektor CSIRT"
            value={selectedSector}
            onChange={(e) => {
              setSelectedSector(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 py-2 font-mono-code text-xs text-zinc-200 cursor-pointer max-w-[190px]"
          >
            <option value="All">Semua Sektor ({items.length})</option>
            {sectors.map((sec) => (
              <option key={sec.name} value={sec.name}>
                {sec.name} ({sec.count})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setOnlyCert((v) => !v);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono-code text-xs cursor-pointer transition-colors ${
              onlyCert
                ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200'
                : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-white'
            }`}
          >
            <Certificate size={13} weight="light" />
            <span>Sertifikat ({bundle?.withCertificateCount ?? 0})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOnlyEmail((v) => !v);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono-code text-xs cursor-pointer transition-colors ${
              onlyEmail
                ? 'border-sky-500/40 bg-sky-500/12 text-sky-200'
                : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-white'
            }`}
          >
            <EnvelopeSimple size={13} weight="light" />
            <span>Email ({bundle?.withEmailCount ?? 0})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOnlyPgp((v) => !v);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono-code text-xs cursor-pointer transition-colors ${
              onlyPgp
                ? 'border-violet-500/40 bg-violet-500/12 text-violet-200'
                : 'border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-white'
            }`}
          >
            <Key size={13} weight="light" />
            <span>PGP</span>
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="modern-panel rounded-xl p-12 text-center font-mono-code text-xs text-zinc-400">
          MEMUAT DIREKTORI CSIRT INDONESIA...
        </div>
      ) : pageItems.length === 0 ? (
        <div className="modern-panel rounded-xl p-12 text-center text-sm text-zinc-400">
          Tidak ditemukan CSIRT yang cocok dengan filter saat ini.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pageItems.map((c) => (
              <article
                key={c.id}
                className="modern-panel modern-card rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono-code text-[10px]">
                    <span className="rounded-md border border-white/[0.08] bg-[#09090B] px-2 py-0.5 text-zinc-300">
                      {c.sector}
                    </span>
                    {c.hasCertificate && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-emerald-300 font-medium">
                        <Certificate size={11} />
                        Sertifikat / HoF
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-base font-semibold text-white leading-snug">
                      {c.name}
                    </h3>
                    <p className="font-mono-code text-[11px] text-sky-400 mt-0.5">{c.domain}</p>
                  </div>

                  {cleanCsirtText(c.appreciation) && (
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1.5 text-[11px] text-emerald-200 flex items-start gap-1.5">
                      <ShieldCheck size={13} weight="light" className="shrink-0 mt-0.5 text-emerald-400" />
                      <span>{cleanCsirtText(c.appreciation)}</span>
                    </div>
                  )}

                  {cleanCsirtText(c.notes) && (
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                      {cleanCsirtText(c.notes)}
                    </p>
                  )}

                  {/* Official Email Box */}
                  {c.email ? (
                    <div className="rounded-lg border border-white/[0.08] bg-[#09090B] px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2 font-mono-code text-xs text-zinc-100">
                        <EnvelopeSimple size={14} className="text-sky-400 shrink-0" />
                        <span className="truncate">{c.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyEmail(c.id, c.email)}
                        className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] px-2 py-1 font-mono-code text-[10px] text-zinc-200 cursor-pointer shrink-0"
                        title="Salin email CSIRT"
                      >
                        {copiedId === c.id ? (
                          <Check size={11} className="text-emerald-400" />
                        ) : (
                          <Copy size={11} />
                        )}
                        <span>{copiedId === c.id ? 'OK' : 'Salin'}</span>
                      </button>
                    </div>
                  ) : (
                    <p className="font-mono-code text-[11px] text-zinc-500 italic">
                      Email belum tercantum — cek portal CSIRT resmi.
                    </p>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center gap-1.5 font-mono-code text-[11px]">
                  {c.email && (
                    <a
                      href={buildDisclosureMailto(c)}
                      className="inline-flex items-center gap-1 rounded-md bg-white hover:bg-zinc-200 text-zinc-950 px-2.5 py-1 font-semibold transition-colors"
                    >
                      <EnvelopeSimple size={12} />
                      <span>Template Lapor</span>
                    </a>
                  )}
                  {c.csirtUrl && (
                    <a
                      href={c.csirtUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.09] px-2.5 py-1 text-zinc-200"
                    >
                      <span>Portal</span>
                      <ArrowSquareOut size={11} />
                    </a>
                  )}
                  {c.pgpKeyUrl && (
                    <a
                      href={c.pgpKeyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-violet-500/25 bg-violet-500/10 hover:bg-violet-500/20 px-2 py-1 text-violet-200"
                    >
                      <Key size={11} />
                      <span>PGP</span>
                    </a>
                  )}
                  {c.rfc2350Url && (
                    <a
                      href={c.rfc2350Url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-zinc-300"
                    >
                      <FileText size={11} />
                      <span>RFC2350</span>
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="modern-panel rounded-xl px-4 py-3 flex items-center justify-between font-mono-code text-xs text-zinc-400">
              <span>
                Menampilkan {((safePage - 1) * PAGE_SIZE + 1).toLocaleString('id-ID')}–
                {Math.min(safePage * PAGE_SIZE, filtered.length).toLocaleString('id-ID')} dari{' '}
                <strong className="text-white">{filtered.length}</strong> CSIRT
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                >
                  <ArrowLeft size={12} />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 px-2.5 py-1 text-zinc-200 cursor-pointer disabled:cursor-default"
                >
                  <span>Next</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

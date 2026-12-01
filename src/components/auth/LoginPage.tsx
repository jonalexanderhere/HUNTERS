import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeSlash,
  Key,
  LockKeyOpen,
  WarningCircle,
} from '@phosphor-icons/react';
import {
  authenticateOperator,
  OPERATOR_ACCOUNTS,
} from '../../data/authConfig';
import { REPORT_META } from '../../data/reportData';
import type { AuthSession, HunterId } from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';

interface LoginPageProps {
  onAuthenticated: (session: AuthSession, remember: boolean) => void;
  onBackToDashboard: () => void;
}

export function LoginPage({
  onAuthenticated,
  onBackToDashboard,
}: LoginPageProps) {
  const [selectedHunter, setSelectedHunter] = useState<HunterId>('GHZR');
  const [identifier, setIdentifier] = useState('ghzr@hunters.sec');
  const [passkey, setPasskey] = useState('');
  const [showPasskey, setShowPasskey] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);

  const selectedAccount =
    OPERATOR_ACCOUNTS.find((a) => a.hunter === selectedHunter) ??
    OPERATOR_ACCOUNTS[0];

  const handleSelectOperator = (hunter: HunterId) => {
    const acc = OPERATOR_ACCOUNTS.find((a) => a.hunter === hunter);
    setSelectedHunter(hunter);
    if (acc) {
      setIdentifier(acc.email);
    }
    setErrorMsg(null);
  };

  const handleAutoFill = () => {
    setIdentifier(selectedAccount.email);
    setPasskey(selectedAccount.passkey);
    setErrorMsg(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isVerifying) return;

    const session = authenticateOperator(identifier, passkey);
    if (!session) {
      setErrorMsg(
        `Kredensial tidak valid. Gunakan ID/Email operator & passkey demo (contoh: ${selectedAccount.passkey}).`
      );
      setShakeKey((k) => k + 1);
      return;
    }

    setErrorMsg(null);
    setIsVerifying(true);
    window.setTimeout(() => {
      onAuthenticated(session, remember);
    }, 420);
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#050505] text-[#F4F4F0] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Fixed Ultra-Subtle Grain Overlay */}
      <div
        aria-hidden="true"
        className="noise-overlay pointer-events-none fixed inset-0 z-30 opacity-[0.024]"
      />

      {/* Ambient Ethereal Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/3 w-[640px] h-[420px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(225,29,72,0.12),rgba(56,189,248,0.05)_55%,transparent_75%)] blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Editorial Split Column */}
        <div className="lg:col-span-6 space-y-7">
          <Reveal>
            <div className="mb-6">
              <button
                type="button"
                onClick={onBackToDashboard}
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-4 py-2 font-mono-code text-xs text-zinc-200 transition-colors duration-300 cursor-pointer"
              >
                <ArrowLeft size={14} weight="light" />
                <span>Back to Full Dashboard</span>
              </button>
            </div>
            <div className="flex items-center gap-3.5">
              <img
                src="/logo-h-monogram.png"
                alt="HUNTERS H Monogram"
                className="h-11 w-11 object-contain brightness-125 saturate-115"
              />
              <span className="h-8 w-px bg-white/10" />
              <img
                src="/logo-hunters.webp"
                alt="HUNTERS by PhoenixCysec"
                className="h-11 w-auto object-contain brightness-150 saturate-125 mix-blend-lighten"
              />
            </div>
          </Reveal>

          <Reveal delayMs={60}>
            <Eyebrow tone="crimson">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              HUNTERS // RESTRICTED ACCESS
            </Eyebrow>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-[-0.03em] leading-[1.03] text-[#F4F4F0] mt-5">
              Operator Access{' '}
              <span className="text-zinc-400">Command Portal.</span>
            </h1>
            <p className="mt-5 text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
              Masuk menggunakan identitas operator untuk mengakses laporan kerentanan,
              peringkat website berisiko tinggi, dan live activity stream tim{' '}
              <span className="font-mono-code text-zinc-200">GHZR</span>,{' '}
              <span className="font-mono-code text-zinc-200">Vroo</span>, dan{' '}
              <span className="font-mono-code text-zinc-200">Wony</span>.
            </p>
          </Reveal>

          <Reveal delayMs={130}>
            <BezelCard innerClassName="p-5 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                    Report Cycle
                  </span>
                  <span className="font-mono-code text-sm font-medium text-zinc-100 mt-1 block">
                    {REPORT_META.reportId}
                  </span>
                </div>
                <div className="sm:border-l sm:border-white/[0.06] sm:pl-5">
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                    Classification
                  </span>
                  <span className="font-mono-code text-xs font-medium text-rose-300 mt-1.5 block">
                    {REPORT_META.classification}
                  </span>
                </div>
                <div className="sm:border-l sm:border-white/[0.06] sm:pl-5">
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                    Authorized Unit
                  </span>
                  <span className="font-mono-code text-xs font-medium text-emerald-300 mt-1.5 block">
                    {REPORT_META.leadUnit}
                  </span>
                </div>
              </div>
            </BezelCard>
          </Reveal>
        </div>

        {/* Right Double-Bezel Authentication Card */}
        <div className="lg:col-span-6">
          <Reveal delayMs={100}>
            <BezelCard innerClassName="p-6 sm:p-9">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
                <div>
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                    SESSION AUTHENTICATION
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-white mt-1">
                    Sign In to Dashboard
                  </h2>
                </div>
                <span className="w-10 h-10 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1] flex items-center justify-center text-zinc-200 shrink-0">
                  <LockKeyOpen size={18} weight="light" />
                </span>
              </div>

              {/* Quick Operator Selector Pills */}
              <div className="mt-6">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                    Select Operator Profile
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoFill}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.1] px-3 py-1 font-mono-code text-[10px] text-zinc-200 transition-colors duration-300 cursor-pointer"
                  >
                    <Key size={12} weight="light" />
                    <span>Auto-Fill Passkey</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {OPERATOR_ACCOUNTS.map((acc) => {
                    const active = selectedHunter === acc.hunter;
                    return (
                      <button
                        key={acc.hunter}
                        type="button"
                        onClick={() => handleSelectOperator(acc.hunter)}
                        className={`rounded-2xl px-3 py-2.5 text-left transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                          active
                            ? 'bg-white/[0.1] ring-1 ring-white/[0.25] text-white'
                            : 'bg-white/[0.025] ring-1 ring-white/[0.06] text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            style={{ backgroundColor: acc.accentHex }}
                            className="w-2 h-2 rounded-full shrink-0"
                          />
                          <span className="font-mono-code text-xs font-semibold">
                            {acc.hunter}
                          </span>
                        </div>
                        <span className="block font-mono-code text-[9px] uppercase tracking-wider text-zinc-400 mt-1">
                          {acc.positionTier}
                        </span>
                        <span className="block font-mono-code text-[10px] text-zinc-500 mt-0.5 truncate">
                          {acc.passkey}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="operator-id"
                    className="block font-mono-code text-[11px] text-zinc-400 mb-1.5"
                  >
                    Operator Callsign or Email
                  </label>
                  <input
                    id="operator-id"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="GHZR atau ghzr@hunters.sec"
                    className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-3 font-mono-code text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-white/[0.28] transition-shadow duration-300"
                  />
                </div>

                <div>
                  <label
                    htmlFor="operator-passkey"
                    className="block font-mono-code text-[11px] text-zinc-400 mb-1.5"
                  >
                    Access Passkey
                  </label>
                  <div className="relative">
                    <input
                      id="operator-passkey"
                      type={showPasskey ? 'text' : 'password'}
                      required
                      value={passkey}
                      onChange={(e) => {
                        setPasskey(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder={`Masukkan passkey (demo: ${selectedAccount.passkey})`}
                      className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] pl-4 pr-11 py-3 font-mono-code text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-white/[0.28] transition-shadow duration-300"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasskey((v) => !v)}
                      aria-label={showPasskey ? 'Sembunyikan passkey' : 'Lihat passkey'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPasskey ? (
                        <EyeSlash size={16} weight="light" />
                      ) : (
                        <Eye size={16} weight="light" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2.5 text-xs text-zinc-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-white/[0.05] accent-rose-500 cursor-pointer"
                    />
                    <span>Keep session active</span>
                  </label>

                  <span className="font-mono-code text-[10px] text-zinc-500">
                    TLS 1.3 · Local Session
                  </span>
                </div>

                {errorMsg && (
                  <div
                    key={shakeKey}
                    role="alert"
                    className="animate-shake-x rounded-2xl bg-rose-500/10 ring-1 ring-rose-500/30 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-200"
                  >
                    <WarningCircle
                      size={16}
                      weight="light"
                      className="text-rose-400 shrink-0 mt-0.5"
                    />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="pt-2">
                  <IslandButton
                    type="submit"
                    variant="primary"
                    disabled={isVerifying}
                    className="w-full"
                    icon={<ArrowUpRight size={16} weight="light" />}
                  >
                    {isVerifying
                      ? `Verifying ${selectedAccount.hunter} Session...`
                      : 'Authenticate & Enter Dashboard'}
                  </IslandButton>
                </div>
              </form>
            </BezelCard>
          </Reveal>
        </div>
      </div>
    </div>
  );
}

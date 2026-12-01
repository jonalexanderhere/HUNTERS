import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeSlash,
  LockKeyOpen,
  ShieldCheck,
  WarningCircle,
} from '@phosphor-icons/react';
import { REPORT_META } from '../../data/reportData';
import { apiLogin } from '../../lib/api';
import type { AuthSession } from '../../types/report';
import { BezelCard } from '../ui/BezelCard';
import { Eyebrow } from '../ui/Eyebrow';
import { IslandButton } from '../ui/IslandButton';
import { Reveal } from '../ui/Reveal';

interface LoginPageProps {
  onAuthenticated: (session: AuthSession) => void;
  onBackToDashboard: () => void;
}

export function LoginPage({
  onAuthenticated,
  onBackToDashboard,
}: LoginPageProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isVerifying) return;

    setErrorMsg(null);
    setIsVerifying(true);

    try {
      const res = await apiLogin(identifier, password, remember);
      setPassword('');
      onAuthenticated(res.operator);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Authentication failed. Check credentials.'
      );
      setShakeKey((k) => k + 1);
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#050505] text-[#F4F4F0] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div
        aria-hidden="true"
        className="noise-overlay pointer-events-none fixed inset-0 z-30 opacity-[0.024]"
      />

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
                <span>Back to Public Report</span>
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
              RESTRICTED // OPERATOR GATEWAY
            </Eyebrow>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-[-0.03em] leading-[1.03] text-[#F4F4F0] mt-5">
              Operator Access{' '}
              <span className="text-zinc-400">Portal.</span>
            </h1>
            <p className="mt-5 text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
              Autentikasi server-side terenkripsi menggunakan PostgreSQL session &amp;{' '}
              <span className="font-mono-code text-zinc-200">scrypt</span> key derivation.
              Hanya operator terotorisasi yang dapat mengelola scope server dan mengirim laporan.
            </p>
          </Reveal>

          <Reveal delayMs={130}>
            <BezelCard innerClassName="p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <ShieldCheck size={20} weight="light" className="text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-emerald-300 block">
                    HARDENED SECURITY POSTURE
                  </span>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    HttpOnly cookie session, CSRF guard, per-IP rate limiting, serta account
                    lockout otomatis aktif pada seluruh endpoint{' '}
                    <span className="font-mono-code text-zinc-200">{REPORT_META.reportId}</span>.
                  </p>
                </div>
              </div>
            </BezelCard>
          </Reveal>
        </div>

        {/* Right Double-Bezel Authentication Card (Zero Auto-Fill, Zero Hints) */}
        <div className="lg:col-span-6">
          <Reveal delayMs={100}>
            <BezelCard innerClassName="p-6 sm:p-9">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
                <div>
                  <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-zinc-500 block">
                    POSTGRESQL AUTHENTICATION
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-white mt-1">
                    Operator Sign In
                  </h2>
                </div>
                <span className="w-10 h-10 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1] flex items-center justify-center text-zinc-200 shrink-0">
                  <LockKeyOpen size={18} weight="light" />
                </span>
              </div>

              <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-5">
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
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="Enter operator identifier"
                    className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] px-4 py-3 font-mono-code text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-white/[0.28] transition-shadow duration-300"
                  />
                </div>

                <div>
                  <label
                    htmlFor="operator-password"
                    className="block font-mono-code text-[11px] text-zinc-400 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="operator-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder="Enter strong operator password"
                      className="w-full rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.09] pl-4 pr-11 py-3 font-mono-code text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-white/[0.28] transition-shadow duration-300"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? (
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
                    <span>Extend session (7 days)</span>
                  </label>

                  <span className="font-mono-code text-[10px] text-zinc-500">
                    HttpOnly · Scrypt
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
                      ? 'Verifying Credentials...'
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

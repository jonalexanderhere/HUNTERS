import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * GPU-safe scroll interpolation using IntersectionObserver (transform + opacity only).
 */
export function Reveal({ children, className = '', delayMs = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '0px 0px -48px 0px', threshold: 0.04 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delayMs}ms`,
        transitionTimingFunction: 'cubic-bezier(0.32, 0.72, 0, 1)',
      }}
      className={`transition-[transform,opacity] duration-700 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface BezelCardProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  size?: 'lg' | 'md';
  interactive?: boolean;
}

/**
 * Double-Bezel (Doppelrand) machined hardware enclosure:
 * Outer translucent shell + concentric inner core with subtle top hairline light.
 */
export function BezelCard({
  children,
  className = '',
  innerClassName = '',
  size = 'lg',
  interactive = false,
}: BezelCardProps) {
  const outer = size === 'lg' ? 'bezel-shell' : 'bezel-shell-md';
  const inner = size === 'lg' ? 'bezel-core' : 'bezel-core-md';
  return (
    <div
      className={`${outer} ${
        interactive
          ? 'group transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 active:scale-[0.99]'
          : ''
      } ${className}`}
    >
      <div className={`${inner} h-full ${innerClassName}`}>{children}</div>
    </div>
  );
}

interface EyebrowPillProps {
  children: ReactNode;
  tone?: 'emerald' | 'rose' | 'sky' | 'amber' | 'neutral';
  pulse?: boolean;
}

export function EyebrowPill({
  children,
  tone = 'neutral',
  pulse = false,
}: EyebrowPillProps) {
  const styles: Record<NonNullable<EyebrowPillProps['tone']>, string> = {
    emerald: 'bg-emerald-500/[0.09] text-emerald-300 ring-1 ring-emerald-400/25',
    rose: 'bg-rose-500/[0.11] text-rose-200 ring-1 ring-rose-400/30',
    sky: 'bg-sky-500/[0.09] text-sky-300 ring-1 ring-sky-400/25',
    amber: 'bg-amber-500/[0.09] text-amber-200 ring-1 ring-amber-400/25',
    neutral: 'bg-white/[0.04] text-zinc-300 ring-1 ring-white/[0.1]',
  };
  const dotColor: Record<NonNullable<EyebrowPillProps['tone']>, string> = {
    emerald: 'bg-emerald-400',
    rose: 'bg-rose-400',
    sky: 'bg-sky-400',
    amber: 'bg-amber-400',
    neutral: 'bg-zinc-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-mono-code text-[10px] font-medium uppercase tracking-[0.2em] ${styles[tone]}`}
    >
      {pulse && <span className={`w-1.5 h-1.5 rounded-full ${dotColor[tone]} animate-pulse`} />}
      {children}
    </span>
  );
}

interface IslandButtonProps {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: 'primary' | 'secondary' | 'accent-rose';
  icon?: ReactNode;
  className?: string;
  disabled?: boolean;
}

/**
 * Button-in-Button CTA architecture with nested circular trailing icon
 * and diagonal spring physics on hover.
 */
export function IslandButton({
  children,
  onClick,
  href,
  variant = 'primary',
  icon,
  className = '',
  disabled = false,
}: IslandButtonProps) {
  const base =
    'group inline-flex items-center justify-between gap-3 rounded-full pl-5 pr-1.5 py-1.5 text-xs sm:text-[13px] font-medium cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-default transition-[transform,background-color,color,box-shadow] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]';

  const variants: Record<NonNullable<IslandButtonProps['variant']>, string> = {
    primary:
      'bg-[#F4F4F5] hover:bg-white text-[#050505] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]',
    secondary:
      'bg-white/[0.04] hover:bg-white/[0.09] text-zinc-100 ring-1 ring-white/[0.11] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]',
    'accent-rose':
      'bg-rose-500/[0.14] hover:bg-rose-500/[0.22] text-rose-100 ring-1 ring-rose-400/30',
  };

  const circleStyles: Record<NonNullable<IslandButtonProps['variant']>, string> = {
    primary: 'bg-[#050505]/10 text-[#050505]',
    secondary: 'bg-white/[0.08] text-zinc-100',
    'accent-rose': 'bg-rose-400/20 text-rose-100',
  };

  const trailingIcon = (
    <span
      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-[1px] group-hover:scale-105 ${circleStyles[variant]}`}
    >
      {icon ?? <ArrowUpRight size={14} weight="light" />}
    </span>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={`${base} ${variants[variant]} ${className}`}
      >
        <span className="truncate">{children}</span>
        {trailingIcon}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${className}`}
    >
      <span className="truncate">{children}</span>
      {trailingIcon}
    </button>
  );
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

export function Reveal({ children, className = '', delayMs = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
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
      { rootMargin: '0px 0px -30px 0px', threshold: 0.02 }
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
      className={`transition-[transform,opacity] duration-500 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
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
 * Clean, simple single-surface card (calm minimalist container).
 */
export function BezelCard({
  children,
  className = '',
  innerClassName = '',
  interactive = false,
}: BezelCardProps) {
  return (
    <div
      className={`rounded-2xl border border-white/[0.075] bg-[#101014] ${
        interactive
          ? 'transition-[border-color,background-color] duration-300 hover:border-white/[0.16] hover:bg-[#14141A]'
          : ''
      } ${className}`}
    >
      <div className={`h-full ${innerClassName}`}>{children}</div>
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
    emerald: 'text-emerald-400',
    rose: 'text-rose-300',
    sky: 'text-sky-300',
    amber: 'text-amber-300',
    neutral: 'text-zinc-400',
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
      className={`inline-flex items-center gap-2 font-mono-code text-[11px] font-medium uppercase tracking-[0.14em] ${styles[tone]}`}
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
    'group inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-[13px] font-medium cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-default transition-[transform,background-color,border-color,color] duration-300';

  const variants: Record<NonNullable<IslandButtonProps['variant']>, string> = {
    primary: 'bg-[#F4F4F5] hover:bg-white text-[#09090B] font-semibold',
    secondary:
      'bg-[#101014] hover:bg-[#17171D] text-zinc-100 border border-white/[0.1]',
    'accent-rose':
      'bg-rose-500/12 hover:bg-rose-500/20 text-rose-200 border border-rose-500/25',
  };

  const trailing = (
    <span className="inline-flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5">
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
        <span>{children}</span>
        {trailing}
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
      <span>{children}</span>
      {trailing}
    </button>
  );
}

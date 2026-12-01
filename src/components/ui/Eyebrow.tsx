import type { ReactNode } from 'react';

interface EyebrowProps {
  children: ReactNode;
  tone?: 'neutral' | 'crimson' | 'emerald';
  className?: string;
}

export function Eyebrow({ children, tone = 'neutral', className = '' }: EyebrowProps) {
  const toneStyle =
    tone === 'crimson'
      ? 'bg-rose-500/10 text-rose-300 ring-1 ring-rose-500/25'
      : tone === 'emerald'
        ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/25'
        : 'bg-white/[0.04] text-zinc-300 ring-1 ring-white/[0.1]';

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-mono-code text-[10px] uppercase tracking-[0.22em] font-medium ${toneStyle} ${className}`}
    >
      {children}
    </span>
  );
}

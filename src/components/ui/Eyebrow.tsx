import type { ReactNode } from 'react';

interface EyebrowProps {
  children: ReactNode;
  tone?: 'neutral' | 'crimson' | 'emerald';
  className?: string;
}

export function Eyebrow({ children, tone = 'neutral', className = '' }: EyebrowProps) {
  const toneStyle =
    tone === 'crimson'
      ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
      : tone === 'emerald'
        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
        : 'border-zinc-800 bg-zinc-900/80 text-zinc-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 border font-mono-code text-[11px] font-medium uppercase tracking-wider ${toneStyle} ${className}`}
    >
      {children}
    </span>
  );
}

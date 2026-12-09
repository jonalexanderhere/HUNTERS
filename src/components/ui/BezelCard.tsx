import type { ReactNode } from 'react';

interface BezelCardProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  interactive?: boolean;
  glow?: 'none' | 'crimson' | 'emerald' | 'sky';
  onClick?: () => void;
  as?: 'div' | 'article' | 'section';
}

export function BezelCard({
  children,
  className = '',
  innerClassName = '',
  interactive = false,
  glow = 'none',
  onClick,
  as: Tag = 'div',
}: BezelCardProps) {
  const interactiveOuter = interactive
    ? 'cursor-pointer hover:from-white/[0.11] hover:to-white/[0.03] hover:ring-white/[0.2] hover:-translate-y-0.5 active:scale-[0.988]'
    : '';

  const glowRing =
    glow === 'crimson'
      ? 'ring-rose-500/25 from-rose-500/[0.12] to-white/[0.02]'
      : glow === 'emerald'
        ? 'ring-emerald-500/25 from-emerald-500/[0.1] to-white/[0.02]'
        : glow === 'sky'
          ? 'ring-sky-500/25 from-sky-500/[0.1] to-white/[0.02]'
          : 'ring-white/[0.085] from-white/[0.055] to-white/[0.015]';

  return (
    <Tag
      onClick={onClick}
      className={`group p-1.5 rounded-[2rem] bg-gradient-to-b ring-1 transition-[transform,box-shadow,background-color] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${glowRing} ${interactiveOuter} ${className}`}
    >
      <div
        className={`h-full w-full rounded-[calc(2rem-0.375rem)] bg-[#09090D] shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)] ${innerClassName}`}
      >
        {children}
      </div>
    </Tag>
  );
}

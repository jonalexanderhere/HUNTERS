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
  const interactiveCls = interactive
    ? 'cursor-pointer hover:border-zinc-700 hover:bg-[#141417] transition-colors duration-150'
    : '';

  const borderCls =
    glow === 'crimson'
      ? 'border-rose-500/30'
      : glow === 'emerald'
        ? 'border-emerald-500/30'
        : glow === 'sky'
          ? 'border-sky-500/30'
          : 'border-zinc-800/90';

  return (
    <Tag
      onClick={onClick}
      className={`group rounded-lg bg-[#111113] border ${borderCls} ${interactiveCls} ${className}`}
    >
      <div className={`h-full w-full ${innerClassName}`}>{children}</div>
    </Tag>
  );
}

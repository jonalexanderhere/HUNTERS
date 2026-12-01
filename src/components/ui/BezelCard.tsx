import type { ReactNode } from 'react';

interface BezelCardProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  interactive?: boolean;
  onClick?: () => void;
  as?: 'div' | 'article' | 'section';
}

export function BezelCard({
  children,
  className = '',
  innerClassName = '',
  interactive = false,
  onClick,
  as: Tag = 'div',
}: BezelCardProps) {
  const interactiveOuter = interactive
    ? 'cursor-pointer hover:bg-white/[0.055] hover:ring-white/[0.16] active:scale-[0.992]'
    : '';

  return (
    <Tag
      onClick={onClick}
      className={`group p-1.5 rounded-[2rem] bg-white/[0.03] ring-1 ring-white/[0.08] transition-[background-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${interactiveOuter} ${className}`}
    >
      <div
        className={`h-full w-full rounded-[calc(2rem-0.375rem)] bg-[#0B0B0E] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] ${innerClassName}`}
      >
        {children}
      </div>
    </Tag>
  );
}

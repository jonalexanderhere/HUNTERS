import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';

interface IslandButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: ReactNode;
  size?: 'sm' | 'md';
}

export function IslandButton({
  children,
  variant = 'primary',
  icon,
  size = 'md',
  className = '',
  ...rest
}: IslandButtonProps) {
  const sizeClasses =
    size === 'sm' ? 'pl-4 pr-1.5 py-1.5 text-xs gap-2.5' : 'pl-6 pr-2 py-2 text-sm gap-3.5';

  const iconBubbleSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';

  const variantClasses =
    variant === 'primary'
      ? 'bg-[#F4F4F0] text-[#050505] hover:bg-white shadow-[0_0_0_1px_rgba(255,255,255,0.12)]'
      : variant === 'secondary'
        ? 'bg-white/[0.05] text-[#F4F4F0] ring-1 ring-white/[0.12] hover:bg-white/[0.09] hover:ring-white/[0.22]'
        : 'bg-transparent text-zinc-300 ring-1 ring-white/[0.08] hover:text-white hover:bg-white/[0.04]';

  const bubbleClasses =
    variant === 'primary'
      ? 'bg-[#050505]/10 text-[#050505]'
      : 'bg-white/[0.08] text-zinc-200';

  return (
    <button
      {...rest}
      className={`group inline-flex items-center justify-between rounded-full font-medium tracking-tight transition-[background-color,transform,box-shadow,color] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${sizeClasses} ${variantClasses} ${className}`}
    >
      <span>{children}</span>
      <span
        className={`${iconBubbleSize} rounded-full flex items-center justify-center shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105 ${bubbleClasses}`}
      >
        {icon ?? <ArrowUpRight size={size === 'sm' ? 14 : 16} weight="light" />}
      </span>
    </button>
  );
}

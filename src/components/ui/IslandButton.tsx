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
    size === 'sm' ? 'px-3 py-1.5 text-xs gap-1.5' : 'px-4 py-2 text-xs sm:text-sm gap-2';

  const variantClasses =
    variant === 'primary'
      ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
      : variant === 'secondary'
        ? 'bg-zinc-900 text-zinc-200 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700'
        : 'bg-transparent text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900';

  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center rounded-md font-medium transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${sizeClasses} ${variantClasses} ${className}`}
    >
      <span>{children}</span>
      {icon ?? <ArrowUpRight size={14} weight="light" />}
    </button>
  );
}

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ArcaneButtonVariant =
  | 'green'
  | 'blue'
  | 'gold'
  | 'purple'
  | 'pink'
  | 'red'
  | 'slate';

export type ArcaneButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ArcaneButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ArcaneButtonVariant;
  size?: ArcaneButtonSize;
  children: ReactNode;
}

const VARIANT_CLASS: Record<ArcaneButtonVariant, string> = {
  green: 'arcane-btn-green arcane-outline',
  blue: 'arcane-btn-blue arcane-outline',
  gold: 'arcane-btn-gold',
  purple: 'arcane-btn-purple arcane-outline',
  pink: 'arcane-btn-pink arcane-outline',
  red: 'arcane-btn-red arcane-outline',
  slate: 'arcane-btn-slate arcane-outline',
};

const SIZE_CLASS: Record<ArcaneButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs rounded-lg',
  sm: 'h-9 px-3.5 text-xs sm:text-sm rounded-xl',
  md: 'h-10 px-4 text-sm rounded-xl',
  lg: 'h-12 px-5 text-base rounded-2xl',
};

export function ArcaneButton({
  variant = 'purple',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...rest
}: ArcaneButtonProps) {
  return (
    <button
      type={type}
      className={`arcane-btn font-display inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 font-bold tracking-wide whitespace-nowrap ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

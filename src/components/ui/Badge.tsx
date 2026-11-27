import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps {
  children: ReactNode;
  variant?: 'neutral' | 'emerald' | 'amber' | 'orange' | 'red';
  className?: string;
}

const variantClasses: Record<NonNullable<BadgeProps['variant']>, string> = {
  neutral: 'bg-[#f2f5f3] text-[#5c6b64] border-[#e2e9e4]',
  emerald: 'bg-[#eaf5ee] text-[#1e644b] border-[#cde6d6]',
  amber: 'bg-[#fdf6e7] text-[#9b6a1b] border-[#f0dfb8]',
  orange: 'bg-[#fff2ea] text-[#b45a2d] border-[#f4d4c2]',
  red: 'bg-[#fdeceb] text-[#a73a2f] border-[#efc8c4]',
};

export function Badge({ children, variant = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

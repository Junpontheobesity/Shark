import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'destructive'
  | 'outline'

interface BadgeProps extends ComponentProps<'span'> {
  variant?: BadgeVariant
}

const variants: Record<BadgeVariant, string> = {
  default: 'border-transparent bg-slate-200 text-foreground',
  success: 'border-transparent bg-emerald-100 text-success',
  warning: 'border-transparent bg-amber-100 text-warning',
  destructive: 'border-transparent bg-red-100 text-destructive',
  outline: 'border-border-strong bg-surface text-secondary',
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex min-h-5 items-center rounded-md border px-2 py-0.5 text-xs font-medium leading-4',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}

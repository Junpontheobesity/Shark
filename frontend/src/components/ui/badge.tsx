import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'destructive'
  | 'outline'
  | 'info'
  | 'in-stock'
  | 'low-stock'
  | 'out-of-stock'
  | 'po-draft'
  | 'po-ordered'
  | 'po-partial'
  | 'po-received'
  | 'po-cancelled'

interface BadgeProps extends ComponentProps<'span'> {
  variant?: BadgeVariant
}

const variants: Record<BadgeVariant, string> = {
  default: 'border-border bg-surface-hover text-foreground',
  success: 'border-in-stock-border bg-in-stock-bg text-in-stock',
  warning: 'border-low-stock-border bg-low-stock-bg text-low-stock',
  destructive: 'border-out-of-stock-border bg-out-of-stock-bg text-out-of-stock',
  outline: 'border-border-strong bg-surface text-secondary',
  info: 'border-po-ordered-border bg-po-ordered-bg text-po-ordered',
  'in-stock': 'border-in-stock-border bg-in-stock-bg text-in-stock',
  'low-stock': 'border-low-stock-border bg-low-stock-bg text-low-stock',
  'out-of-stock': 'border-out-of-stock-border bg-out-of-stock-bg text-out-of-stock',
  'po-draft': 'border-po-draft-border bg-po-draft-bg text-po-draft',
  'po-ordered': 'border-po-ordered-border bg-po-ordered-bg text-po-ordered',
  'po-partial': 'border-po-partial-border bg-po-partial-bg text-po-partial',
  'po-received': 'border-po-received-border bg-po-received-bg text-po-received',
  'po-cancelled': 'border-po-cancelled-border bg-po-cancelled-bg text-po-cancelled',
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

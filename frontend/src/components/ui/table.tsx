import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <table
      className={cn('w-full caption-bottom text-sm', className)}
      {...props}
    />
  )
}

export function TableHeader({
  className,
  ...props
}: ComponentProps<'thead'>) {
  return (
    <thead
      className={cn('bg-surface-subtle [&_tr]:border-b [&_tr]:border-border', className)}
      {...props}
    />
  )
}

export function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return (
    <tbody
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  )
}

export function TableFooter({
  className,
  ...props
}: ComponentProps<'tfoot'>) {
  return (
    <tfoot
      className={cn('border-t border-border bg-surface-subtle font-medium', className)}
      {...props}
    />
  )
}

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      className={cn('min-h-[40px] border-b border-border transition-colors hover:bg-surface-hover/70', className)}
      {...props}
    />
  )
}

export function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      className={cn(
        'h-[36px] px-3 text-left align-middle text-xs font-semibold uppercase tracking-[0.04em] text-muted',
        className,
      )}
      {...props}
    />
  )
}

export function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td
      className={cn('px-3 py-2.5 align-middle text-sm text-foreground', className)}
      {...props}
    />
  )
}

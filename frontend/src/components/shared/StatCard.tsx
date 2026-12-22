import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { SkeletonLines } from './Skeleton'

export type StatCardTone = 'neutral' | 'destructive' | 'warning' | 'success'

interface StatCardProps {
  title: string
  description?: string
  value?: string
  subValue?: string
  footer?: ReactNode
  icon?: ReactNode
  tone?: StatCardTone
  to?: string
  badge?: ReactNode
  isLoading?: boolean
  isError?: boolean
}

const toneStyles: Record<
  StatCardTone,
  {
    card: string
    icon: string
    label: string
  }
> = {
  neutral: {
    card: 'border-t-2 border-t-primary',
    icon: 'text-secondary',
    label: 'text-secondary',
  },
  destructive: {
    card: 'border-t-2 border-t-out-of-stock',
    icon: 'text-out-of-stock',
    label: 'text-out-of-stock',
  },
  warning: {
    card: 'border-t-2 border-t-low-stock',
    icon: 'text-low-stock',
    label: 'text-low-stock',
  },
  success: {
    card: 'border-t-2 border-t-in-stock',
    icon: 'text-in-stock',
    label: 'text-in-stock',
  },
}

export function StatCard({
  title,
  description,
  value,
  subValue,
  footer,
  icon,
  tone = 'neutral',
  to,
  badge,
  isLoading = false,
  isError = false,
}: StatCardProps) {
  const styles = toneStyles[tone]
  const content = (
    <article
      className={cn(
        'min-w-0 rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-strong',
        styles.card,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          {icon && (
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 flex size-4 shrink-0 items-center justify-center',
                styles.icon,
              )}
            >
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2
              className={cn(
                'text-xs font-semibold uppercase tracking-[0.04em]',
                styles.label,
              )}
            >
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-xs leading-5 text-muted">
                {description}
              </p>
            )}
            {isLoading ? (
              <div
                role="status"
                aria-busy="true"
                aria-label={`Loading ${title}`}
                className="mt-2 h-10"
              >
                <SkeletonLines
                  label={`Loading ${title}`}
                  className="w-full"
                  decorative
                />
              </div>
            ) : (
              <p className="mt-1.5 text-2xl font-semibold leading-none tracking-tight tabular-nums text-foreground">
                {isError ? 'Unavailable' : value ?? '—'}
              </p>
            )}
            {subValue && !isLoading && !isError && (
              <p className="mt-1.5 text-xs tabular-nums text-muted">
                {subValue}
              </p>
            )}
          </div>
        </div>
        {badge && !isLoading && !isError && (
          <div className="shrink-0">{badge}</div>
        )}
      </div>
      {footer && !isLoading && !isError && (
        <div className="mt-2.5 text-xs">{footer}</div>
      )}
    </article>
  )

  if (to && !isLoading && !isError) {
    return (
      <Link
        to={to}
        className="block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {content}
      </Link>
    )
  }

  return content
}

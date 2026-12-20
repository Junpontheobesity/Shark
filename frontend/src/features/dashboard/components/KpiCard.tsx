import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SkeletonLines } from '@/components/ui/xevrion-loader-set'

type KpiCardTone = 'neutral' | 'destructive' | 'warning' | 'success'

interface KpiCardProps {
  title: string
  value?: string
  subValue?: string
  footer?: ReactNode
  icon?: ReactNode
  tone?: KpiCardTone
  to?: string
  badge?: ReactNode
  isLoading?: boolean
  isError?: boolean
}

const toneStyles: Record<
  KpiCardTone,
  {
    card: string
    icon: string
    label: string
    hover: string
  }
> = {
  neutral: {
    card: 'border-slate-200 bg-white',
    icon: 'bg-slate-100 text-slate-700',
    label: 'text-slate-600',
    hover: 'hover:border-slate-300 hover:bg-slate-50',
  },
  destructive: {
    card: 'border-destructive/40 bg-red-50/70',
    icon: 'bg-red-100 text-destructive',
    label: 'text-destructive',
    hover: 'hover:border-destructive/50 hover:bg-red-50',
  },
  warning: {
    card: 'border-amber-200 bg-amber-50/70',
    icon: 'bg-amber-100 text-warning',
    label: 'text-warning',
    hover: 'hover:border-amber-300 hover:bg-amber-50',
  },
  success: {
    card: 'border-emerald-200 bg-emerald-50/70',
    icon: 'bg-emerald-100 text-success',
    label: 'text-success',
    hover: 'hover:border-emerald-300 hover:bg-emerald-50',
  },
}

export function KpiCard({
  title,
  value,
  subValue,
  footer,
  icon,
  tone = 'neutral',
  to,
  badge,
  isLoading = false,
  isError = false,
}: KpiCardProps) {
  const styles = toneStyles[tone]
  const cardClassName = `min-w-0 rounded-lg border p-4 ${styles.card}`
  const content = (
    <article className={cardClassName}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {icon && (
            <span
              aria-hidden="true"
              className={`flex size-9 shrink-0 items-center justify-center rounded-md ${styles.icon}`}
            >
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2 className={`text-sm font-medium ${styles.label}`}>{title}</h2>
            {isLoading ? (
              <div
                role="status"
                aria-busy="true"
                aria-label={`Loading ${title}`}
                className="mt-3 h-11"
              >
                <SkeletonLines
                  label={`Loading ${title}`}
                  title={`Loading ${title}`}
                  detail=""
                  className="w-full"
                  decorative
                />
              </div>
            ) : (
              <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">
                {isError ? 'Unavailable' : value ?? '—'}
              </p>
            )}
            {subValue && !isLoading && !isError && (
              <p className="mt-1 text-xs text-slate-500">{subValue}</p>
            )}
          </div>
        </div>
        {badge && !isLoading && !isError && (
          <div className="shrink-0">{badge}</div>
        )}
      </div>
      {footer && !isLoading && !isError && (
        <div className="mt-2 text-xs">{footer}</div>
      )}
    </article>
  )

  if (to && !isLoading && !isError) {
    return (
      <Link
        to={to}
        className={`block rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${styles.hover}`}
      >
        {content}
      </Link>
    )
  }

  return content
}

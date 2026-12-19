import type { ReactNode } from 'react'
import { SkeletonLines } from '@/components/ui/xevrion-loader-set'

interface KpiCardProps {
  title: string
  value?: string
  subValue?: string
  footer?: ReactNode
  isLoading?: boolean
  isError?: boolean
}

export function KpiCard({
  title,
  value,
  subValue,
  footer,
  isLoading = false,
  isError = false,
}: KpiCardProps) {
  return (
    <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-medium text-slate-600">{title}</h2>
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
      {footer && !isLoading && !isError && (
        <div className="mt-2 text-xs">{footer}</div>
      )}
    </article>
  )
}

import { useId, type ReactNode } from 'react'
import { EmptyState, ErrorState, LoadingState } from '@/components/QueryState'

interface DashboardWidgetProps {
  title: string
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  errorMessage: string
  isEmpty?: boolean
  emptyMessage?: string
  emptyIcon?: ReactNode
  footer?: ReactNode
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function DashboardWidget({
  title,
  isLoading,
  isError,
  onRetry,
  errorMessage,
  isEmpty = false,
  emptyMessage = 'No data available.',
  emptyIcon,
  footer,
  action,
  className,
  children,
}: DashboardWidgetProps) {
  const headingId = `dashboard-widget-${useId().replaceAll(':', '')}`

  return (
    <section
      aria-labelledby={headingId}
      className={`min-w-0 rounded-lg border border-slate-200 bg-white p-4 ${className ?? ''}`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2
          id={headingId}
          className="text-sm font-semibold text-slate-900"
        >
          {title}
        </h2>
        {action}
      </div>
      {isLoading ? (
        <LoadingState label={`Loading ${title.toLowerCase()}`} />
      ) : isError ? (
        <ErrorState
          message={errorMessage}
          onRetry={onRetry}
          retryLabel="Retry"
        />
      ) : isEmpty ? (
        <EmptyState message={emptyMessage} icon={emptyIcon} />
      ) : (
        <>
          {children}
          {footer && (
            <div className="mt-3 border-t border-slate-200 pt-3">
              {footer}
            </div>
          )}
        </>
      )}
    </section>
  )
}

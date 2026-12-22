import { useId, type ReactNode } from 'react'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryState'
import { cn } from '@/lib/utils'

interface DashboardWidgetProps {
  title: string
  description?: string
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
  description,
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
      className={cn(
        'min-w-0 rounded-lg border border-border bg-surface p-4',
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2
          id={headingId}
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        {action}
      </div>
      {description && (
        <p className="-mt-1.5 mb-3 text-xs leading-5 text-muted">
          {description}
        </p>
      )}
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
            <div className="mt-3 border-t border-border pt-3">
              {footer}
            </div>
          )}
        </>
      )}
    </section>
  )
}

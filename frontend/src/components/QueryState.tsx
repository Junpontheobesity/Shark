import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { SkeletonLines } from '@/components/ui/xevrion-loader-set'

interface LoadingStateProps {
  label: string
}

export function LoadingState({ label }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      className="rounded-lg border border-border bg-surface px-4 py-6 text-sm text-muted"
    >
      <SkeletonLines
        label={label}
        title={label}
        detail=""
        className="w-full max-w-80"
        decorative
      />
    </div>
  )
}

interface ErrorStateProps {
  message: string
  onRetry?: () => void
  retryLabel?: string
  children?: ReactNode
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = 'Try again',
  children,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-out-of-stock-border bg-out-of-stock-bg px-4 py-3 text-sm text-out-of-stock"
    >
      <span>{message}</span>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
      {children}
    </div>
  )
}

interface EmptyStateProps {
  message: string
  action?: ReactNode
  icon?: ReactNode
}

export function EmptyState({ message, action, icon }: EmptyStateProps) {
  return (
    <div
      role="status"
      className="rounded-lg border border-dashed border-border-strong bg-surface-subtle/60 px-4 py-8 text-center text-sm text-muted"
    >
      {icon && (
        <div aria-hidden="true" className="mb-2.5 flex justify-center">
          {icon}
        </div>
      )}
      <p className="font-medium text-foreground">{message}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

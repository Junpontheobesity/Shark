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
      className="rounded-md border border-border bg-surface px-4 py-6 text-sm text-secondary"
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/20 bg-red-50 px-4 py-4 text-sm text-destructive"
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
      className="rounded-md border border-dashed border-border bg-surface px-4 py-10 text-center text-sm text-secondary"
    >
      {icon && (
        <div aria-hidden="true" className="mb-3 flex justify-center">
          {icon}
        </div>
      )}
      <p className="font-medium text-foreground">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

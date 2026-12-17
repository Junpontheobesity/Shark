import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface LoadingStateProps {
  label: string
}

export function LoadingState({ label }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="rounded-md border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600"
    >
      {label}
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800"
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
}

export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div role="status" className="py-10 text-center text-sm text-slate-600">
      <p>{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

import { PackagePlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/shared/StatusBadge'
import type { PurchaseOrderStatus } from '../types'

interface PurchaseOrderActionsProps {
  poId: number
  status: PurchaseOrderStatus
  role: 'admin' | 'storekeeper' | null
  hasOutstandingLines: boolean
  pending: boolean
  onMarkOrdered: () => void
  onOpenReceiveDrawer: () => void
  onCancel: () => void
}

export function PurchaseOrderActions({
  poId,
  status,
  role,
  hasOutstandingLines,
  pending,
  onMarkOrdered,
  onOpenReceiveDrawer,
  onCancel,
}: PurchaseOrderActionsProps) {
  const isDraft = status === 'DRAFT'
  const isPartiallyReceived = status === 'PARTIALLY_RECEIVED'
  const canCancel =
    status === 'DRAFT' ||
    status === 'ORDERED' ||
    status === 'PARTIALLY_RECEIVED'
  const canReceive = status === 'ORDERED' || status === 'PARTIALLY_RECEIVED'
  const cancelLabel = isPartiallyReceived ? 'Cancel remainder' : 'Cancel'

  return (
    <>
      <StatusBadge status={status} showDot />
      <div
        role="group"
        aria-label="Purchase order actions"
        className="flex flex-wrap items-center gap-2"
      >
        {role === 'admin' && isDraft && (
          <button
            type="button"
            onClick={onMarkOrdered}
            disabled={pending}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
          >
            Mark ordered
          </button>
        )}
        {canReceive && (
          <>
            <Link
              to={`/purchase-orders/${poId}/receive`}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Receive
            </Link>
            {hasOutstandingLines && (
              <button
                type="button"
                onClick={onOpenReceiveDrawer}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <PackagePlus aria-hidden="true" className="size-4 text-accent" />
                Quick receive
              </button>
            )}
          </>
        )}
        {role === 'admin' && isDraft && (
          <Link
            to={`/purchase-orders/${poId}/edit`}
            className="inline-flex h-9 items-center justify-center rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Edit purchase order
          </Link>
        )}
        {role === 'admin' && canCancel && (
          <button
            type="button"
            aria-label={
              isPartiallyReceived
                ? 'Cancel purchase order remainder'
                : 'Cancel purchase order'
            }
            onClick={onCancel}
            disabled={pending}
            className="inline-flex h-9 items-center justify-center rounded-md border border-out-of-stock-border bg-out-of-stock-bg px-3.5 text-sm font-medium text-out-of-stock transition-colors hover:bg-out-of-stock-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
          >
            {cancelLabel}
          </button>
        )}
      </div>
    </>
  )
}

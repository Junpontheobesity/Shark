import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ErrorState, LoadingState } from '@/components/shared/QueryState'
import { useReceiveStock } from '@/features/stock/hooks'
import { useRequestKey } from '@/features/stock/useRequestKey'
import {
  outstandingQuantity,
  PurchaseOrderReceiveForm,
} from '../components/PurchaseOrderReceiveForm'
import { usePurchaseOrder } from '../hooks'

export function PurchaseOrderReceivePage() {
  const { id } = useParams()
  const poId = id ? Number(id) : 0
  const navigate = useNavigate()
  const purchaseOrder = usePurchaseOrder(poId)
  const receive = useReceiveStock()
  const { requestKey, regenerateRequestKey } = useRequestKey()

  if (purchaseOrder.isLoading) {
    return (
      <section>
        <LoadingState label="Loading purchase order..." />
      </section>
    )
  }

  if (purchaseOrder.error || !purchaseOrder.data) {
    return (
      <section>
        <ErrorState
          message="The purchase order could not be loaded."
          onRetry={() => void purchaseOrder.refetch()}
        />
      </section>
    )
  }

  const po = purchaseOrder.data
  const openStatuses = po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED'
  const outstandingLines = po.lines.filter(
    (line) => outstandingQuantity(line) > 0,
  )
  if (!openStatuses || outstandingLines.length === 0) {
    return (
      <section className="space-y-4">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Receive purchase order
        </h1>
        <p role="status" className="text-sm text-secondary">
          {openStatuses
            ? 'No outstanding quantities remain on this purchase order.'
            : 'This purchase order cannot receive stock.'}
        </p>
        <Link
          to={`/purchase-orders/${po.id}`}
          className="inline-flex h-10 items-center rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-hover"
        >
          Back to purchase order
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link
            to={`/purchase-orders/${po.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary underline-offset-4 hover:text-foreground hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Back to {po.po_number}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Receive purchase order
            </h1>
            <StatusBadge status={po.status} showDot />
          </div>
        </div>
        <Link
          to={`/purchase-orders/${po.id}`}
          className="inline-flex h-9 items-center rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground hover:bg-surface-hover"
        >
          Back
        </Link>
      </div>

      <div className="rounded-lg border border-border bg-surface p-3.5">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
          Purchase order
        </p>
        <p className="mt-1 font-mono text-sm font-semibold text-foreground">
          {po.po_number}
        </p>
      </div>

      <PurchaseOrderReceiveForm
        layout="page"
        outstandingLines={outstandingLines}
        receivePending={receive.isPending}
        onSubmit={async (lines) => {
          await receive.mutateAsync({
            po: po.id,
            request_key: requestKey,
            lines,
          })
          regenerateRequestKey()
          toast.success('Stock received.')
          navigate(`/purchase-orders/${po.id}`)
        }}
      />
    </section>
  )
}

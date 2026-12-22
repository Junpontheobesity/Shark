import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorState, LoadingState } from '@/components/shared/QueryState'
import { useAuth } from '@/features/auth/useAuth'
import { ApiError } from '@/lib/apiClient'
import { formatCurrency } from '@/lib/formatters'
import { PurchaseOrderActions } from '../components/PurchaseOrderActions'
import { PurchaseOrderLinesTable } from '../components/PurchaseOrderLinesTable'
import { PurchaseOrderPipeline } from '../components/PurchaseOrderPipeline'
import { PurchaseOrderReceiptsSection } from '../components/PurchaseOrderReceiptsSection'
import { PurchaseOrderReceiveDrawer } from '../components/PurchaseOrderReceiveDrawer'
import {
  useCancelPurchaseOrder,
  useMarkPurchaseOrderOrdered,
  usePurchaseOrder,
} from '../hooks'
import { outstandingQuantity } from '../utils'

export function PurchaseOrderDetailPage() {
  const { id } = useParams()
  const poId = id ? Number(id) : 0
  const { role } = useAuth()
  const purchaseOrder = usePurchaseOrder(poId)
  const markOrdered = useMarkPurchaseOrderOrdered(poId)
  const cancel = useCancelPurchaseOrder(poId)
  const [markDialogOpen, setMarkDialogOpen] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [receiveDrawerOpen, setReceiveDrawerOpen] = useState(false)

  async function confirmMarkOrdered() {
    try {
      await markOrdered.mutateAsync()
      setMarkDialogOpen(false)
      toast.success('Purchase order marked ordered.')
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'The purchase order could not be marked ordered.',
      )
    }
  }

  async function confirmCancel() {
    try {
      await cancel.mutateAsync()
      setCancelDialogOpen(false)
      toast.success('Purchase order cancelled.')
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'The purchase order could not be cancelled.',
      )
    }
  }

  if (purchaseOrder.isLoading) {
    return (
      <section><LoadingState label="Loading purchase order..." /></section>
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
  const canReceive =
    po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED'
  const isPartiallyReceived = po.status === 'PARTIALLY_RECEIVED'
  const outstandingLines = po.lines.filter(
    (line) => outstandingQuantity(line) > 0,
  )
  const hasReceivedItems = po.lines.some((line) => line.quantity_received > 0)
  const cancelConfirmLabel = isPartiallyReceived
    ? 'Cancel remainder'
    : 'Cancel purchase order'
  const cancelDescription = isPartiallyReceived
    ? 'Already received stock remains. Only the unreceived remainder will be cancelled.'
    : 'This cancels the purchase order and all unreceived quantities.'
  const pending = markOrdered.isPending || cancel.isPending

  return (
    <section className="space-y-4">
      <PageHeader
        title={po.po_number}
        description={po.supplier_name}
        backTo="/purchase-orders"
        backLabel="Back to purchase orders"
        actions={
          <PurchaseOrderActions
            poId={po.id}
            status={po.status}
            role={role}
            hasOutstandingLines={outstandingLines.length > 0}
            pending={pending}
            onMarkOrdered={() => setMarkDialogOpen(true)}
            onOpenReceiveDrawer={() => setReceiveDrawerOpen(true)}
            onCancel={() => setCancelDialogOpen(true)}
          />
        }
      />

      <PurchaseOrderPipeline
        status={po.status}
        hasReceivedItems={hasReceivedItems}
      />

      <dl className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
            Supplier
          </dt>
          <dd className="mt-1 text-sm font-medium text-foreground">
            {po.supplier_name}
          </dd>
        </div>
        <div>
          <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
            Order date
          </dt>
          <dd className="mt-1 text-sm tabular-nums text-foreground">
            {po.order_date || '-'}
          </dd>
        </div>
        <div>
          <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
            Expected date
          </dt>
          <dd className="mt-1 text-sm tabular-nums text-foreground">
            {po.expected_date || '-'}
          </dd>
        </div>
        <div>
          <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
            Total cost
          </dt>
          <dd className="mt-1 text-sm font-medium tabular-nums text-foreground">
            {formatCurrency(po.total_cost)}
          </dd>
        </div>
        <div>
          <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
            Created by
          </dt>
          <dd className="mt-1 text-sm tabular-nums text-foreground">
            User {po.created_by}
          </dd>
        </div>
      </dl>

      {po.notes && (
        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted">
            Notes
          </h2>
          <p className="mt-1.5 whitespace-pre-wrap text-sm text-foreground">
            {po.notes}
          </p>
        </div>
      )}

      <PurchaseOrderLinesTable lines={po.lines} status={po.status} />

      <PurchaseOrderReceiptsSection poId={poId} />

      {canReceive && outstandingLines.length > 0 && (
        <PurchaseOrderReceiveDrawer
          open={receiveDrawerOpen}
          onOpenChange={setReceiveDrawerOpen}
          purchaseOrder={po}
          outstandingLines={outstandingLines}
          canCancelRemainder={role === 'admin' && isPartiallyReceived}
          onRequestCancelRemainder={() => setCancelDialogOpen(true)}
        />
      )}

      {role === 'admin' && (
        <>
          <ConfirmDialog
            open={markDialogOpen}
            onOpenChange={setMarkDialogOpen}
            onConfirm={() => void confirmMarkOrdered()}
            title={`Mark ${po.po_number} ordered?`}
            description="This changes the purchase order from DRAFT to ORDERED."
            confirmLabel="Mark ordered"
            confirmDisabled={markOrdered.isPending}
          />
          <ConfirmDialog
            open={cancelDialogOpen}
            onOpenChange={setCancelDialogOpen}
            onConfirm={() => void confirmCancel()}
            title={
              isPartiallyReceived
                ? `Cancel the remainder of ${po.po_number}?`
                : `Cancel ${po.po_number}?`
            }
            description={cancelDescription}
            confirmLabel={cancelConfirmLabel}
            destructive
            confirmDisabled={cancel.isPending}
          />
        </>
      )}
    </section>
  )
}

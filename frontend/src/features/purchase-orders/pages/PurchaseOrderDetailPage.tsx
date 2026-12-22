import { useState } from 'react'
import { PackagePlus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorState, LoadingState, EmptyState } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ApiError } from '@/lib/apiClient'
import { formatCurrency, formatDateTime } from '@/lib/formatters'
import { useAuth } from '@/features/auth/useAuth'
import { useStockDocuments } from '@/features/stock/hooks'
import type { StockDocument } from '@/features/stock/types'
import { PurchaseOrderPipeline } from '../components/PurchaseOrderPipeline'
import { PurchaseOrderReceiveDrawer } from '../components/PurchaseOrderReceiveDrawer'
import { outstandingQuantity } from '../components/PurchaseOrderReceiveForm'
import {
  useCancelPurchaseOrder,
  useMarkPurchaseOrderOrdered,
  usePurchaseOrder,
} from '../hooks'

const receiptPageSize = 20

export function PurchaseOrderDetailPage() {
  const { id } = useParams()
  const poId = id ? Number(id) : 0
  const { role } = useAuth()
  const purchaseOrder = usePurchaseOrder(poId)
  const markOrdered = useMarkPurchaseOrderOrdered(poId)
  const cancel = useCancelPurchaseOrder(poId)
  const [receiptPagination, setReceiptPagination] = useState({ poId, page: 1 })
  const receiptPage = receiptPagination.poId === poId ? receiptPagination.page : 1
  const receipts = useStockDocuments({
    page: receiptPage,
    po: poId,
    doc_type: 'RECEIPT',
    page_size: receiptPageSize,
  })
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
  const isDraft = po.status === 'DRAFT'
  const canCancel =
    po.status === 'DRAFT' ||
    po.status === 'ORDERED' ||
    po.status === 'PARTIALLY_RECEIVED'
  const canReceive =
    po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED'
  const isPartiallyReceived = po.status === 'PARTIALLY_RECEIVED'
  const outstandingLines = po.lines.filter(
    (line) => outstandingQuantity(line) > 0,
  )
  const hasReceivedItems = po.lines.some((line) => line.quantity_received > 0)
  const remainingLabel =
    po.status === 'DRAFT'
      ? 'Not received'
      : po.status === 'CANCELLED'
        ? 'Cancelled remainder'
        : 'Outstanding'
  const cancelLabel = isPartiallyReceived ? 'Cancel remainder' : 'Cancel'
  const cancelConfirmLabel = isPartiallyReceived
    ? 'Cancel remainder'
    : 'Cancel purchase order'
  const cancelDescription = isPartiallyReceived
    ? 'Already received stock remains. Only the unreceived remainder will be cancelled.'
    : 'This cancels the purchase order and all unreceived quantities.'
  const pending = markOrdered.isPending || cancel.isPending

  const receiptColumns: readonly DataTableColumn<StockDocument>[] = [
    {
      id: 'doc_number',
      header: 'Document',
      cell: (receipt) => (
        <Link
          to={`/stock/documents/${receipt.id}`}
          className="font-mono text-xs font-medium text-foreground underline-offset-4 hover:underline"
        >
          {receipt.doc_number}
        </Link>
      ),
    },
    {
      id: 'created_at',
      header: 'Created',
      cell: (receipt) => (
        <span className="text-xs tabular-nums text-secondary">
          {formatDateTime(receipt.created_at)}
        </span>
      ),
    },
    {
      id: 'created_by',
      header: 'Created by',
      cell: (receipt) => (
        <span className="tabular-nums text-secondary">
          User {receipt.created_by}
        </span>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <PageHeader
        title={po.po_number}
        description={po.supplier_name}
        backTo="/purchase-orders"
        backLabel="Back to purchase orders"
        actions={
          <>
            <StatusBadge status={po.status} showDot />
            <div
              role="group"
              aria-label="Purchase order actions"
              className="flex flex-wrap items-center gap-2"
            >
              {role === 'admin' && isDraft && (
                <button
                  type="button"
                  onClick={() => setMarkDialogOpen(true)}
                  disabled={pending}
                  className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
                >
                  Mark ordered
                </button>
              )}
              {canReceive && (
                <>
                  <Link
                    to={`/purchase-orders/${po.id}/receive`}
                    className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Receive
                  </Link>
                  {outstandingLines.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setReceiveDrawerOpen(true)}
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
                  to={`/purchase-orders/${po.id}/edit`}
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
                  onClick={() => setCancelDialogOpen(true)}
                  disabled={pending}
                  className="inline-flex h-9 items-center justify-center rounded-md border border-out-of-stock-border bg-out-of-stock-bg px-3.5 text-sm font-medium text-out-of-stock transition-colors hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
                >
                  {cancelLabel}
                </button>
              )}
            </div>
          </>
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

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full min-w-[38rem] text-left text-sm">
          <thead className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-[0.04em] text-muted">
            <tr>
              <th className="px-4 py-2.5">Product</th>
              <th className="px-4 py-2.5 text-right">Ordered</th>
              <th className="px-4 py-2.5 text-right">Received</th>
              <th className="px-4 py-2.5 text-right">{remainingLabel}</th>
              <th className="px-4 py-2.5 text-right">Unit cost</th>
            </tr>
          </thead>
          <tbody>
            {po.lines.map((line) => {
              const remaining = line.quantity_ordered - line.quantity_received
              const pct =
                line.quantity_ordered > 0
                  ? Math.min(100, (line.quantity_received / line.quantity_ordered) * 100)
                  : 0
              return (
                <tr key={line.id} className="border-b border-border last:border-0 hover:bg-surface-hover/50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">
                      Product {line.product}
                    </div>
                    <div className="mt-1.5 h-1.5 w-36 overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className={`h-full rounded-full ${
                          remaining === 0
                            ? 'bg-in-stock'
                            : line.quantity_received > 0
                              ? 'bg-po-partial'
                              : 'bg-border-strong'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-foreground">
                    {line.quantity_ordered}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-in-stock">
                    {line.quantity_received}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                    {remaining}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-secondary">
                    {formatCurrency(line.unit_cost)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {po.status === 'CANCELLED' && (
        <p className="-mt-2 text-xs text-muted">
          Any unreceived quantities were cancelled and are not expected.
        </p>
      )}

      <div className="rounded-lg border border-border bg-surface">
        <h2 className="border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
          Receipts
        </h2>
        <div className="p-3">
          {receipts.isLoading ? (
            <LoadingState label="Loading receipts..." />
          ) : receipts.error ? (
            <ErrorState
              message="Receipts could not be loaded."
              onRetry={() => void receipts.refetch()}
            />
          ) : !receipts.data || receipts.data.results.length === 0 ? (
            <EmptyState message="No receipts recorded." />
          ) : (
            <DataTable
              columns={receiptColumns}
              rows={receipts.data.results}
              getRowId={(receipt) => receipt.id}
              page={receiptPage}
              pageSize={receiptPageSize}
              total={receipts.data.count}
              sort={null}
              onPageChange={(nextPage) => setReceiptPagination({ poId, page: nextPage })}
              onSortChange={() => undefined}
              emptyMessage="No receipts recorded."
            />
          )}
        </div>
      </div>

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

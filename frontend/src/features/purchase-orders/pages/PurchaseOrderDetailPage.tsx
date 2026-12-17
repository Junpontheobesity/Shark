import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { StatusBadge } from '@/components/StatusBadge'
import { ApiError } from '@/types/auth'
import { useAuth } from '@/features/auth/useAuth'
import { useStockDocuments } from '@/features/stock/hooks'
import {
  useCancelPurchaseOrder,
  useMarkPurchaseOrderOrdered,
  usePurchaseOrder,
} from '../hooks'

export function PurchaseOrderDetailPage() {
  const { id } = useParams()
  const poId = id ? Number(id) : 0
  const { role } = useAuth()
  const purchaseOrder = usePurchaseOrder(poId)
  const markOrdered = useMarkPurchaseOrderOrdered(poId)
  const cancel = useCancelPurchaseOrder(poId)
  const receipts = useStockDocuments({
    po: poId,
    doc_type: 'RECEIPT',
    page_size: 100,
  })
  const [markDialogOpen, setMarkDialogOpen] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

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
      <section role="status" className="text-sm text-slate-600">
        Loading purchase order...
      </section>
    )
  }

  if (purchaseOrder.error || !purchaseOrder.data) {
    return (
      <section role="alert" className="text-sm text-red-700">
        The purchase order could not be loaded.
      </section>
    )
  }

  const po = purchaseOrder.data
  const isDraft = po.status === 'DRAFT'
  const canCancel =
    po.status === 'DRAFT' ||
    po.status === 'ORDERED' ||
    po.status === 'PARTIALLY_RECEIVED'
  const pending = markOrdered.isPending || cancel.isPending

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{po.po_number}</h1>
          <StatusBadge status={po.status} />
        </div>
        <div className="flex flex-wrap gap-2">
          {(po.status === 'ORDERED' ||
            po.status === 'PARTIALLY_RECEIVED') && (
            <Link
              to={`/purchase-orders/${po.id}/receive`}
              className="h-10 rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Receive
            </Link>
          )}
          {role === 'admin' && (
            <>
            {isDraft && (
              <Link
                to={`/purchase-orders/${po.id}/edit`}
                className="h-10 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Edit purchase order
              </Link>
            )}
            {isDraft && (
              <button
                type="button"
                onClick={() => setMarkDialogOpen(true)}
                disabled={pending}
                className="h-10 rounded-md bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Mark ordered
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                aria-label="Cancel purchase order"
                onClick={() => setCancelDialogOpen(true)}
                disabled={pending}
                className="h-10 rounded-md border border-red-300 px-4 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Cancel
              </button>
            )}
            </>
          )}
        </div>
      </div>

      <dl className="grid gap-4 rounded-md border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-xs font-medium uppercase text-slate-500">
            Supplier
          </dt>
          <dd className="mt-1 text-sm">Supplier {po.supplier}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase text-slate-500">
            Order date
          </dt>
          <dd className="mt-1 text-sm">{po.order_date || '-'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase text-slate-500">
            Expected date
          </dt>
          <dd className="mt-1 text-sm">{po.expected_date || '-'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase text-slate-500">
            Created by
          </dt>
          <dd className="mt-1 text-sm">User {po.created_by}</dd>
        </div>
      </dl>

      {po.notes && (
        <div className="rounded-md border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Notes</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
            {po.notes}
          </p>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Ordered</th>
              <th className="px-4 py-3">Received</th>
              <th className="px-4 py-3">Unit cost</th>
            </tr>
          </thead>
          <tbody>
            {po.lines.map((line) => (
              <tr key={line.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3 font-medium">Product {line.product}</td>
                <td className="px-4 py-3">{line.quantity_ordered}</td>
                <td className="px-4 py-3">{line.quantity_received}</td>
                <td className="px-4 py-3">{line.unit_cost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-md border border-slate-200 bg-white">
        <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">
          Receipts
        </h2>
        {receipts.isLoading ? (
          <p role="status" className="px-4 py-4 text-sm text-slate-600">
            Loading receipts...
          </p>
        ) : receipts.error ? (
          <p role="alert" className="px-4 py-4 text-sm text-red-700">
            Receipts could not be loaded.
          </p>
        ) : !receipts.data || receipts.data.results.length === 0 ? (
          <p className="px-4 py-4 text-sm text-slate-600">
            No receipts recorded.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Document</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Created by</th>
                </tr>
              </thead>
              <tbody>
                {receipts.data.results.map((receipt) => (
                  <tr key={receipt.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 font-medium">{receipt.doc_number}</td>
                    <td className="px-4 py-3">
                      {new Date(receipt.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">User {receipt.created_by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
            title={`Cancel ${po.po_number}?`}
            description="This cancels the remaining purchase order remainder."
            confirmLabel="Cancel purchase order"
            destructive
            confirmDisabled={cancel.isPending}
          />
        </>
      )}
    </section>
  )
}

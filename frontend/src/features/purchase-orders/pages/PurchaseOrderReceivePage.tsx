import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/StatusBadge'
import { ApiError } from '@/types/auth'
import { ErrorState, LoadingState } from '@/components/QueryState'
import { useReceiveStock } from '@/features/stock/hooks'
import { useRequestKey } from '@/features/stock/useRequestKey'
import { usePurchaseOrder } from '../hooks'
import { createReceiveSchema } from '../schemas'
import type { PurchaseOrderLine, PurchaseOrderStatus } from '../types'
import { Spinner } from '@/components/ui/xevrion-loader-set'

interface ReceiveLineFormValue {
  quantity: string
}

interface ReceiveFormValues {
  lines: ReceiveLineFormValue[]
}

function outstandingQuantity(line: PurchaseOrderLine): number {
  return Math.max(
    0,
    line.quantity_ordered - line.quantity_received,
  )
}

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
  if (!openStatuses) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Receive purchase order</h1>
        <p role="status" className="text-sm text-slate-700">
          This purchase order cannot receive stock.
        </p>
        <Link
          to={`/purchase-orders/${po.id}`}
          className="inline-flex h-11 items-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Back to purchase order
        </Link>
      </section>
    )
  }

  return (
    <ReceiveForm
      poId={po.id}
      poNumber={po.po_number}
      status={po.status}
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
  )
}

interface ReceiveFormProps {
  poId: number
  poNumber: string
  status: PurchaseOrderStatus
  outstandingLines: PurchaseOrderLine[]
  receivePending: boolean
  onSubmit: (lines: Array<{ po_item: number; quantity: number }>) => Promise<void>
}

function ReceiveForm({
  poId,
  poNumber,
  status,
  outstandingLines,
  receivePending,
  onSubmit,
}: ReceiveFormProps) {
  const [submitting, setSubmitting] = useState(false)
  const form = useForm<ReceiveFormValues>({
    resolver: zodResolver(
      createReceiveSchema(
        outstandingLines.map((line) => outstandingQuantity(line)),
      ),
    ),
    defaultValues: {
      lines: outstandingLines.map(() => ({
        quantity: '',
      })),
    },
  })

  async function submit(values: ReceiveFormValues) {
    if (receivePending || submitting) return
    setSubmitting(true)

    const lines = values.lines
      .map((line, index) => ({
        po_item: outstandingLines[index].id,
        quantity: Number(line.quantity),
      }))
      .filter((line) => line.quantity > 0)

    try {
      await onSubmit(lines)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'The stock receipt could not be submitted.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">Receive purchase order</h1>
          <StatusBadge status={status} showDot />
        </div>
        <Link
          to={`/purchase-orders/${poId}`}
          className="h-11 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Back
        </Link>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-600">Purchase order</p>
        <p className="mt-1 font-semibold text-slate-950">{poNumber}</p>
      </div>

      <form
        aria-label="Receive stock form"
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
        noValidate
        aria-busy={receivePending || submitting}
        className="space-y-4"
      >
        <div className="rounded-md border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="hidden border-b border-slate-200 text-xs uppercase text-slate-500 md:table-header-group">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Ordered</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">Outstanding</th>
                <th className="px-4 py-3">Received quantity</th>
              </tr>
            </thead>
            <tbody>
              {outstandingLines.map((line, index) => (
                <tr key={line.id} className="block border-b border-slate-100 p-4 last:border-0 md:table-row md:p-0">
                  <td className="block px-0 py-1 font-medium md:table-cell md:px-4 md:py-3">
                    <span className="mr-2 text-xs uppercase text-slate-500 md:hidden">Product</span>
                    Product {line.product}
                  </td>
                  <td className="block px-0 py-1 md:table-cell md:px-4 md:py-3">
                    <span className="mr-2 text-xs uppercase text-slate-500 md:hidden">Ordered</span>
                    {line.quantity_ordered}
                  </td>
                  <td className="block px-0 py-1 md:table-cell md:px-4 md:py-3">
                    <span className="mr-2 text-xs uppercase text-slate-500 md:hidden">Received</span>
                    {line.quantity_received}
                  </td>
                  <td className="block px-0 py-1 md:table-cell md:px-4 md:py-3">
                    <span className="mr-2 text-xs uppercase text-slate-500 md:hidden">Outstanding</span>
                    {outstandingQuantity(line)}
                  </td>
                  <td className="block px-0 pt-3 md:table-cell md:px-4 md:py-3">
                    <label htmlFor={`received-quantity-${line.id}`} className="mb-1 block text-xs font-medium text-slate-700 md:hidden">
                      Received quantity
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      id={`received-quantity-${line.id}`}
                      aria-label={`Received quantity for Product ${line.product}, line ${index + 1}`}
                      aria-invalid={Boolean(form.formState.errors.lines?.[index]?.quantity)}
                      aria-describedby={form.formState.errors.lines?.[index]?.quantity ? `received-quantity-${line.id}-error` : undefined}
                      disabled={receivePending}
                      className="h-11 w-full rounded-md border border-slate-300 px-3 text-sm md:w-28"
                      {...form.register(`lines.${index}.quantity`)}
                    />
                    {form.formState.errors.lines?.[index]?.quantity && (
                      <p id={`received-quantity-${line.id}-error`} role="alert" className="mt-1 max-w-52 text-xs text-red-700">
                        {form.formState.errors.lines[index]?.quantity?.message}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {form.formState.errors.lines?.root?.message && (
          <p role="alert" className="text-sm text-red-700">
            {form.formState.errors.lines.root.message}
          </p>
        )}
        {form.formState.errors.lines?.message && (
          <p role="alert" className="text-sm text-red-700">
            {form.formState.errors.lines.message}
          </p>
        )}

        <button
          type="submit"
          disabled={receivePending || submitting}
          aria-busy={receivePending || submitting || undefined}
          aria-label={receivePending || submitting ? 'Receiving stock...' : 'Receive stock'}
          className="h-11 w-44 rounded-md bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {receivePending || submitting ? (
            <span className="inline-flex items-center gap-2" role="status" aria-label="Receiving stock...">
              <Spinner decorative className="size-4 text-white" />
              <span>Receiving stock...</span>
            </span>
          ) : 'Receive stock'}
        </button>
      </form>
    </section>
  )
}

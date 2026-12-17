import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/StatusBadge'
import { ApiError } from '@/types/auth'
import { useReceiveStock } from '@/features/stock/hooks'
import { useRequestKey } from '@/features/stock/useRequestKey'
import { usePurchaseOrder } from '../hooks'
import { createReceiveSchema } from '../schemas'
import type { PurchaseOrderLine, PurchaseOrderStatus } from '../types'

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
          className="inline-flex h-10 items-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-100"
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
          <StatusBadge status={status} />
        </div>
        <Link
          to={`/purchase-orders/${poId}`}
          className="h-10 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Back
        </Link>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-600">Purchase order</p>
        <p className="mt-1 font-semibold text-slate-950">{poNumber}</p>
      </div>

      <form
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
        noValidate
        className="space-y-4"
      >
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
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
                <tr key={line.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-medium">Product {line.product}</td>
                  <td className="px-4 py-3">{line.quantity_ordered}</td>
                  <td className="px-4 py-3">{line.quantity_received}</td>
                  <td className="px-4 py-3">{outstandingQuantity(line)}</td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      aria-label="Received quantity"
                      disabled={receivePending}
                      className="h-10 w-28 rounded-md border border-slate-300 px-3 text-sm"
                      {...form.register(`lines.${index}.quantity`)}
                    />
                    {form.formState.errors.lines?.[index]?.quantity && (
                      <p className="mt-1 max-w-52 text-xs text-red-700">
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
          className="h-10 rounded-md bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Receive stock
        </button>
      </form>
    </section>
  )
}

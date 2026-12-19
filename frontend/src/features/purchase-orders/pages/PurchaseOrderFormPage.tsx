import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ErrorState, LoadingState } from '@/components/QueryState'
import { LineItemsEditor, type LineItemValue } from '@/components/LineItemsEditor'
import { ApiError } from '@/types/auth'
import { useProductSearch } from '@/features/products/hooks'
import { useSuppliers } from '@/features/suppliers/hooks'
import {
  useCreatePurchaseOrder,
  usePurchaseOrder,
  useUpdatePurchaseOrder,
} from '../hooks'
import {
  purchaseOrderSchema,
  type PurchaseOrderFormValues,
} from '../schemas'
import { Spinner } from '@/components/ui/xevrion-loader-set'

export function PurchaseOrderFormPage() {
  const { id } = useParams()
  const invalidEditId =
    id !== undefined &&
    (!/^\d+$/.test(id) || Number(id) <= 0)
  const poId = id !== undefined && !invalidEditId ? Number(id) : 0
  const isEdit = id !== undefined
  const navigate = useNavigate()
  const purchaseOrder = usePurchaseOrder(poId)
  const suppliers = useSuppliers({ is_active: true, page_size: 100 })
  const createPurchaseOrder = useCreatePurchaseOrder()
  const updatePurchaseOrder = useUpdatePurchaseOrder(poId)
  const [productSearch, setProductSearch] = useState('')
  const productsQuery = useProductSearch(productSearch)
  const products = productsQuery.data?.results ?? []
  const [lineItemsOverride, setLineItemsOverride] =
    useState<LineItemValue[] | null>(null)

  const form = useForm<PurchaseOrderFormValues>({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      supplier: '',
      order_date: '',
      expected_date: '',
      notes: '',
      lines: [
        {
          product: '',
          quantity: 1,
          unitCost: '',
        },
      ],
    },
  })

  useEffect(() => {
    if (!isEdit) return
    if (!purchaseOrder.data) return
    if (purchaseOrder.data.status !== 'DRAFT') return

    const po = purchaseOrder.data
    form.reset({
      supplier: String(po.supplier),
      order_date: po.order_date ?? '',
      expected_date: po.expected_date ?? '',
      notes: po.notes ?? '',
      lines: po.lines.map((line) => ({
        product: String(line.product),
        quantity: line.quantity_ordered,
        unitCost: line.unit_cost,
      })),
    })
  }, [form, isEdit, purchaseOrder.data])

  function updateLines(next: LineItemValue[]) {
    setLineItemsOverride(next)
    form.setValue(
      'lines',
      next.map((item) => ({
        product: item.product ? String(item.product.id) : '',
        quantity: item.quantity,
        unitCost: item.unitCost ?? '',
      })),
      { shouldValidate: true },
    )
  }

  async function submit(values: PurchaseOrderFormValues) {
    const input = {
      supplier: Number(values.supplier),
      order_date: values.order_date || null,
      expected_date: values.expected_date || null,
      notes: values.notes.trim() || null,
      lines: values.lines.map((line) => ({
        product: Number(line.product),
        quantity_ordered: line.quantity,
        unit_cost: line.unitCost,
      })),
    }

    try {
      const saved = isEdit
        ? await updatePurchaseOrder.mutateAsync(input)
        : await createPurchaseOrder.mutateAsync(input)
      navigate(`/purchase-orders/${saved.id}`)
    } catch (error) {
      if (error instanceof ApiError) {
        let unmapped = false
        for (const [field, messages] of Object.entries(error.details)) {
          if (field === 'supplier') {
            form.setError('supplier', {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
          } else if (field === 'expected_date') {
            form.setError('expected_date', {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
          } else {
            unmapped = true
          }
        }
        if (unmapped) toast.error(error.message)
      } else {
        toast.error(
          isEdit
            ? 'The purchase order could not be updated.'
            : 'The purchase order could not be created.',
        )
      }
    }
  }

  if (isEdit && purchaseOrder.isLoading) {
    return (
      <section>
        <LoadingState label="Loading purchase order..." />
      </section>
    )
  }

  if (invalidEditId) {
    return (
      <section><ErrorState message="Invalid purchase order ID." /></section>
    )
  }

  if (isEdit && purchaseOrder.error) {
    return (
      <section>
        <ErrorState
          message="The purchase order could not be loaded."
          onRetry={() => void purchaseOrder.refetch()}
        />
      </section>
    )
  }

  if (
    isEdit &&
    !purchaseOrder.isLoading &&
    purchaseOrder.data &&
    purchaseOrder.data.status !== 'DRAFT'
  ) {
    return (
      <section role="alert" className="text-sm text-red-700">
        Only DRAFT purchase orders can be edited.
      </section>
    )
  }

  const pending =
    createPurchaseOrder.isPending || updatePurchaseOrder.isPending
  const defaultLineItems: LineItemValue[] = [
    {
      key: 'line-item-1',
      product: null,
      quantity: 1,
      unitCost: '',
    },
  ]
  const editLineItems: LineItemValue[] =
    isEdit && purchaseOrder.data?.status === 'DRAFT'
      ? purchaseOrder.data.lines.map((line, index) => ({
          key: `line-item-${index + 1}`,
          product: {
            id: line.product,
            sku: `Product ${line.product}`,
            name: `Product ${line.product}`,
            unit_cost: line.unit_cost,
            quantity_on_hand: 0,
            is_active: true,
          },
          quantity: line.quantity_ordered,
          unitCost: line.unit_cost,
        }))
      : defaultLineItems
  const lineItems = lineItemsOverride ?? editLineItems

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">
        {isEdit ? 'Edit purchase order' : 'New purchase order'}
      </h1>
      <form
        noValidate
        className="max-w-4xl space-y-5"
        onSubmit={form.handleSubmit(submit)}
      >
        <label className="grid max-w-md gap-1 text-sm font-medium text-slate-700">
          Supplier
          <select
            aria-label="Supplier"
            {...form.register('supplier')}
            disabled={pending || suppliers.isLoading}
            className="h-11 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Select a supplier</option>
            {suppliers.data?.results.map((supplier) => (
              <option key={supplier.id} value={String(supplier.id)}>
                {supplier.name}
              </option>
            ))}
          </select>
        </label>
        {form.formState.errors.supplier && (
          <p role="alert" className="text-sm text-red-700">
            {form.formState.errors.supplier.message}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Order date
            <input
              type="date"
              {...form.register('order_date')}
              disabled={pending}
              className="h-11 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Expected date
            <input
              type="date"
              {...form.register('expected_date')}
              disabled={pending}
              className="h-11 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </label>
        </div>
        {form.formState.errors.expected_date && (
          <p role="alert" className="text-sm text-red-700">
            {form.formState.errors.expected_date.message}
          </p>
        )}

        <label className="grid max-w-2xl gap-1 text-sm font-medium text-slate-700">
          Notes
          <textarea
            {...form.register('notes')}
            disabled={pending}
            className="min-h-24 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </label>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Line items</h2>
          <LineItemsEditor
            value={lineItems}
            onChange={updateLines}
            products={products}
            search={productSearch}
            onSearchChange={setProductSearch}
            isLoading={productsQuery.isLoading}
            error={productsQuery.error}
            showUnitCost
          />
          {form.formState.errors.lines && (
            <p role="alert" className="text-sm text-red-700">
              {form.formState.errors.lines.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={pending}
            className="h-11 rounded-md border border-slate-300 px-4 text-sm text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            aria-label={pending ? (isEdit ? 'Saving changes...' : 'Creating purchase order...') : (isEdit ? 'Save changes' : 'Create purchase order')}
            className="h-11 w-44 rounded-md bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {pending ? (
              <span className="inline-flex items-center gap-2" role="status" aria-label={isEdit ? 'Saving changes...' : 'Creating purchase order...'}>
                <Spinner decorative className="size-4 text-white" />
                <span>{isEdit ? 'Saving changes...' : 'Creating purchase order...'}</span>
              </span>
            ) : (isEdit ? 'Save changes' : 'Create purchase order')}
          </button>
        </div>
      </form>
    </section>
  )
}

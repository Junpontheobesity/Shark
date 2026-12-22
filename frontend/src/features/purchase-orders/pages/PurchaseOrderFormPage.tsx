import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { LineItemsEditor, type LineItemValue } from '@/components/shared/LineItemsEditor'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorState, LoadingState } from '@/components/shared/QueryState'
import { Spinner } from '@/components/shared/Spinner'
import { useProductSearch } from '@/features/products/hooks'
import { useSuppliers } from '@/features/suppliers/hooks'
import { ApiError } from '@/lib/apiClient'
import { PurchaseOrderErrorSummary } from '../components/PurchaseOrderErrorSummary'
import { PurchaseOrderHeaderFields } from '../components/PurchaseOrderHeaderFields'
import {
  useCreatePurchaseOrder,
  usePurchaseOrder,
  useUpdatePurchaseOrder,
} from '../hooks'
import {
  purchaseOrderSchema,
  type PurchaseOrderFormValues,
} from '../schemas'
import { collectPurchaseOrderErrors } from '../utils'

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
  const [showErrorSummary, setShowErrorSummary] = useState(false)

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

  function showAndFocusErrorSummary() {
    setShowErrorSummary(true)
    window.requestAnimationFrame(() =>
      document.getElementById('purchase-order-error-summary')?.focus(),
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
        let mapped = false
        for (const [field, messages] of Object.entries(error.details)) {
          if (field === 'supplier') {
            form.setError('supplier', {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
            mapped = true
          } else if (field === 'expected_date') {
            form.setError('expected_date', {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
            mapped = true
          } else {
            unmapped = true
          }
        }
        if (mapped) showAndFocusErrorSummary()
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
      <section role="alert" className="rounded-lg border border-out-of-stock-border bg-out-of-stock-bg p-4 text-sm text-out-of-stock">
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
  const supplierOptions = suppliers.data?.results ?? []
  const supplierLoadFailed = Boolean(suppliers.error)
  const noActiveSuppliers =
    suppliers.data !== undefined &&
    supplierOptions.length === 0 &&
    !suppliers.isLoading &&
    !supplierLoadFailed
  const { lineFieldErrors, errorSummaryItems } = collectPurchaseOrderErrors(
    form.formState.errors,
    form.getFieldState,
    lineItems.length,
  )
  const linesError = form.formState.errors.lines?.message

  return (
    <section className="space-y-4">
      <PageHeader
        title={isEdit ? 'Edit purchase order' : 'New purchase order'}
        backTo={isEdit && poId > 0 ? `/purchase-orders/${poId}` : '/purchase-orders'}
        backLabel={isEdit ? 'Back to purchase order' : 'Back to purchase orders'}
      />
      {showErrorSummary && (
        <PurchaseOrderErrorSummary items={errorSummaryItems} />
      )}
      <form
        noValidate
        className="max-w-4xl space-y-5 rounded-lg border border-border bg-surface p-5"
        onSubmit={form.handleSubmit(submit, showAndFocusErrorSummary)}
      >
        <PurchaseOrderHeaderFields
          register={form.register}
          pending={pending}
          supplierOptions={supplierOptions}
          suppliersLoading={suppliers.isLoading}
          hasSuppliersData={Boolean(suppliers.data)}
          supplierLoadFailed={supplierLoadFailed}
          noActiveSuppliers={noActiveSuppliers}
          onRetrySuppliers={() => void suppliers.refetch()}
          supplierError={form.formState.errors.supplier?.message}
          expectedDateError={form.formState.errors.expected_date?.message}
        />

        <div className="space-y-2">
          <h2 id="line-items-heading" className="text-sm font-semibold">
            Line items
          </h2>
          <LineItemsEditor
            value={lineItems}
            onChange={updateLines}
            products={products}
            search={productSearch}
            onSearchChange={setProductSearch}
            isLoading={productsQuery.isLoading}
            error={productsQuery.error}
            showUnitCost
            fieldErrors={lineFieldErrors}
            disabled={pending}
          />
          {linesError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {linesError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={pending}
            className="h-10 rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            aria-label={pending ? (isEdit ? 'Saving changes...' : 'Creating purchase order...') : (isEdit ? 'Save changes' : 'Create purchase order')}
            className="inline-flex h-10 min-w-44 items-center justify-center whitespace-nowrap rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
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

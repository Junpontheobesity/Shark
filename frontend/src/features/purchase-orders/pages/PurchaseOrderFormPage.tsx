import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ErrorState, LoadingState } from '@/components/shared/QueryState'
import { PageHeader } from '@/components/shared/PageHeader'
import { LineItemsEditor, type LineItemValue } from '@/components/shared/LineItemsEditor'
import { ApiError } from '@/lib/apiClient'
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
import { Spinner } from '@/components/shared/Spinner'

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
  const supplierError = form.formState.errors.supplier?.message
  const expectedDateError = form.formState.errors.expected_date?.message
  const supplierDescriptionIds = [
    supplierError ? 'supplier-error' : undefined,
    suppliers.isLoading ? 'supplier-loading' : undefined,
    supplierLoadFailed ? 'supplier-load-error' : undefined,
    noActiveSuppliers ? 'supplier-empty' : undefined,
  ]
    .filter((id): id is string => Boolean(id))
    .join(' ')
  const lineFieldErrors: Record<
    number,
    Partial<Record<'product' | 'quantity' | 'unitCost', string>>
  > = {}
  const errorSummaryItems: Array<{
    id: string
    label: string
    message: string
  }> = []

  if (supplierError) {
    errorSummaryItems.push({
      id: 'supplier',
      label: 'Supplier',
      message: supplierError,
    })
  }
  if (expectedDateError) {
    errorSummaryItems.push({
      id: 'expected-date',
      label: 'Expected date',
      message: expectedDateError,
    })
  }

  const linesError = form.formState.errors.lines?.message
  if (linesError) {
    errorSummaryItems.push({
      id: 'line-items-heading',
      label: 'Line items',
      message: linesError,
    })
  }

  lineItems.forEach((_, index) => {
    const errors: Partial<
      Record<'product' | 'quantity' | 'unitCost', string>
    > = {}
    const productError = form.getFieldState(
      `lines.${index}.product`,
    ).error?.message
    const quantityError = form.getFieldState(
      `lines.${index}.quantity`,
    ).error?.message
    const unitCostError = form.getFieldState(
      `lines.${index}.unitCost`,
    ).error?.message

    if (productError) {
      errors.product = productError
      errorSummaryItems.push({
        id: `line-item-${index + 1}-product`,
        label: `Line ${index + 1} product`,
        message: productError,
      })
    }
    if (quantityError) {
      errors.quantity = quantityError
      errorSummaryItems.push({
        id: `line-item-${index + 1}-quantity`,
        label: `Line ${index + 1} quantity`,
        message: quantityError,
      })
    }
    if (unitCostError) {
      errors.unitCost = unitCostError
      errorSummaryItems.push({
        id: `line-item-${index + 1}-unit-cost`,
        label: `Line ${index + 1} unit cost`,
        message: unitCostError,
      })
    }
    if (Object.keys(errors).length > 0) lineFieldErrors[index] = errors
  })

  return (
    <section className="space-y-4">
      <PageHeader
        title={isEdit ? 'Edit purchase order' : 'New purchase order'}
        backTo={isEdit && poId > 0 ? `/purchase-orders/${poId}` : '/purchase-orders'}
        backLabel={isEdit ? 'Back to purchase order' : 'Back to purchase orders'}
      />
      {showErrorSummary && errorSummaryItems.length > 0 && (
        <div
          id="purchase-order-error-summary"
          role="alert"
          aria-labelledby="purchase-order-error-summary-title"
          tabIndex={-1}
          className="max-w-4xl rounded-lg border border-out-of-stock-border bg-out-of-stock-bg px-4 py-3 text-sm text-out-of-stock focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <h2
            id="purchase-order-error-summary-title"
            className="font-semibold"
          >
            Purchase order errors
          </h2>
          <ul className="mt-2 list-inside list-disc space-y-1">
            {errorSummaryItems.map((item) => (
              <li key={`${item.id}-${item.message}`}>
                <a className="underline underline-offset-2" href={`#${item.id}`}>
                  {item.label}: {item.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <form
        noValidate
        className="max-w-4xl space-y-5 rounded-lg border border-border bg-surface p-5"
        onSubmit={form.handleSubmit(submit, showAndFocusErrorSummary)}
      >
        <label className="grid max-w-md gap-1.5 text-xs font-medium text-secondary">
          Supplier
          <select
            id="supplier"
            aria-label="Supplier"
            aria-invalid={Boolean(supplierError)}
            aria-describedby={supplierDescriptionIds || undefined}
            {...form.register('supplier')}
            disabled={
              pending ||
              suppliers.isLoading ||
              (!suppliers.data && supplierLoadFailed) ||
              noActiveSuppliers
            }
            className="h-10 rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15"
          >
            <option value="">Select a supplier</option>
            {supplierOptions.map((supplier) => (
              <option key={supplier.id} value={String(supplier.id)}>
                {supplier.name}
              </option>
            ))}
          </select>
        </label>
        {suppliers.isLoading && (
          <p id="supplier-loading" role="status" className="text-sm text-secondary">
            Loading suppliers...
          </p>
        )}
        {supplierLoadFailed && (
          <div id="supplier-load-error">
            <ErrorState
              message="Active suppliers could not be loaded."
              onRetry={() => void suppliers.refetch()}
              retryLabel="Retry suppliers"
            />
          </div>
        )}
        {noActiveSuppliers && (
          <p id="supplier-empty" role="status" className="text-sm text-secondary">
            No active suppliers are available.
          </p>
        )}
        {supplierError && (
          <p id="supplier-error" role="alert" className="text-xs font-medium text-destructive">
            {supplierError}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-medium text-secondary">
            Order date
            <input
              type="date"
              {...form.register('order_date')}
              disabled={pending}
              className="h-10 rounded-md border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-secondary">
            Expected date
            <input
              id="expected-date"
              type="date"
              aria-invalid={Boolean(expectedDateError)}
              aria-describedby={expectedDateError ? 'expected-date-error' : undefined}
              {...form.register('expected_date')}
              disabled={pending}
              className="h-10 rounded-md border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15"
            />
          </label>
        </div>
        {expectedDateError && (
          <p id="expected-date-error" role="alert" className="text-xs font-medium text-destructive">
            {expectedDateError}
          </p>
        )}

        <label className="grid max-w-2xl gap-1.5 text-xs font-medium text-secondary">
          Notes
          <textarea
            {...form.register('notes')}
            disabled={pending}
            className="min-h-24 rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15"
          />
        </label>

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
            className="h-10 w-44 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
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

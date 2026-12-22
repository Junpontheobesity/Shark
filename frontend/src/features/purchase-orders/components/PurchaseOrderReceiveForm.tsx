import { zodResolver } from '@hookform/resolvers/zod'
import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { SerialInput } from '@/components/shared/SerialInput'
import { ErrorState, LoadingState } from '@/components/shared/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/shared/Spinner'
import { getProduct } from '@/features/products/api'
import { productKeys } from '@/features/products/hooks'
import type { ReceiptLineInput } from '@/features/stock/types'
import { ApiError } from '@/lib/apiClient'
import type { ProductDetail } from '@/features/products/types'
import { cn } from '@/lib/utils'
import { createReceiveSchema } from '../schemas'
import type { PurchaseOrderLine } from '../types'

interface ReceiveLineFormValue {
  quantity: string
  serials?: string[]
}

interface ReceiveFormValues {
  lines: ReceiveLineFormValue[]
}

export function outstandingQuantity(line: PurchaseOrderLine): number {
  return Math.max(0, line.quantity_ordered - line.quantity_received)
}

export interface PurchaseOrderReceiveFormProps {
  outstandingLines: PurchaseOrderLine[]
  receivePending: boolean
  onSubmit: (lines: ReceiptLineInput[]) => Promise<void>
  layout?: 'page' | 'drawer'
  onCancelRemainder?: () => void
  cancelRemainderLabel?: string
}

export function PurchaseOrderReceiveForm({
  outstandingLines,
  receivePending,
  onSubmit,
  layout = 'page',
  onCancelRemainder,
  cancelRemainderLabel = 'Cancel remainder',
}: PurchaseOrderReceiveFormProps) {
  const [submitting, setSubmitting] = useState(false)
  const productIds = [...new Set(outstandingLines.map((line) => line.product))]
  const productQueries = useQueries({
    queries: productIds.map((productId) => ({
      queryKey: productKeys.detail(productId),
      queryFn: () => getProduct(productId),
    })),
  })
  const productById = new Map<number, ProductDetail | undefined>(
    productIds.map((productId, index) => [
      productId,
      productQueries[index]?.data,
    ]),
  )
  const metadataLoading = productQueries.some((query) => query.isFetching)
  const metadataErrors = productQueries.filter((query) => query.isError)
  const metadataReady =
    !metadataLoading &&
    metadataErrors.length === 0 &&
    productQueries.every((query) => query.data !== undefined)
  const serializedLines = outstandingLines.map((line) => {
    const product = productById.get(line.product)
    return product ? product.tracks_serial === 1 : undefined
  })
  const form = useForm<ReceiveFormValues>({
    resolver: zodResolver(
      createReceiveSchema(
        outstandingLines.map((line) => outstandingQuantity(line)),
        serializedLines,
      ),
    ),
    defaultValues: {
      lines: outstandingLines.map(() => ({
        quantity: '',
        serials: [],
      })),
    },
  })
  const formLines = form.watch('lines')
  const isPending = receivePending || submitting

  const hasNonSerializedLines = outstandingLines.some((line) => {
    const product = productById.get(line.product)
    return product !== undefined && product.tracks_serial !== 1
  })

  function fillLineRemaining(index: number) {
    const remaining = outstandingQuantity(outstandingLines[index])
    form.setValue(`lines.${index}.quantity`, String(remaining), {
      shouldDirty: true,
      shouldValidate: true,
    })
  }

  function fillAllNonSerialized() {
    outstandingLines.forEach((line, index) => {
      const product = productById.get(line.product)
      if (product && product.tracks_serial !== 1) {
        form.setValue(
          `lines.${index}.quantity`,
          String(outstandingQuantity(line)),
          { shouldDirty: true, shouldValidate: true },
        )
      }
    })
  }

  async function submit(values: ReceiveFormValues) {
    if (isPending || !metadataReady) return

    const lines: ReceiptLineInput[] = []
    for (const [index, line] of values.lines.entries()) {
      const quantity = Number(line.quantity)
      if (quantity <= 0) continue

      const purchaseOrderLine = outstandingLines[index]
      const product = productById.get(purchaseOrderLine.product)
      if (!product) {
        toast.error('Product details are unavailable. Retry before receiving.')
        return
      }

      lines.push({
        po_item: purchaseOrderLine.id,
        quantity,
        ...(product.tracks_serial === 1
          ? {
              serials: (line.serials ?? [])
                .map((serial) => serial.trim().toUpperCase())
                .filter(Boolean),
            }
          : {}),
      })
    }

    setSubmitting(true)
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

  function retryProductMetadata() {
    metadataErrors.forEach((query) => {
      void query.refetch()
    })
  }

  return (
    <form
      aria-label="Receive stock form"
      onSubmit={(event) => void form.handleSubmit(submit)(event)}
      noValidate
      aria-busy={isPending || metadataLoading}
      className="space-y-4"
    >
      {metadataLoading && (
        <LoadingState label="Loading product details..." />
      )}
      {metadataErrors.length > 0 && (
        <ErrorState
          message="Product details could not be loaded."
          onRetry={retryProductMetadata}
          retryLabel="Retry product details"
        />
      )}

      {metadataReady && hasNonSerializedLines && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs text-secondary">
          <span>
            Enter quantities received against each line. Over-receiving is blocked.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={fillAllNonSerialized}
          >
            Fill remaining
          </Button>
        </div>
      )}

      {layout === 'drawer' ? (
        <div className="space-y-3">
          {outstandingLines.map((line, index) => {
            const product = productById.get(line.product)
            const remaining = outstandingQuantity(line)
            const rawQuantity = formLines[index]?.quantity ?? ''
            const parsedQuantity = rawQuantity === '' ? 0 : Number(rawQuantity)
            const isOverReceiving =
              Number.isFinite(parsedQuantity) && parsedQuantity > remaining
            const afterReceipt = Math.min(
              line.quantity_ordered,
              line.quantity_received + Math.max(0, parsedQuantity),
            )
            const progressPct =
              line.quantity_ordered > 0
                ? Math.min(100, (afterReceipt / line.quantity_ordered) * 100)
                : 0
            const lineError = form.formState.errors.lines?.[index]?.quantity?.message

            return (
              <div
                key={line.id}
                className={cn(
                  'rounded-lg border p-3 transition-colors',
                  isOverReceiving
                    ? 'border-out-of-stock-border bg-out-of-stock-bg/40'
                    : 'border-border bg-surface',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {product?.name ?? `Product ${line.product}`}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      {product?.sku && (
                        <span className="font-mono">{product.sku}</span>
                      )}
                      {product?.tracks_serial === 1 && (
                        <Badge variant="info">Serial</Badge>
                      )}
                    </div>
                  </div>
                  <Badge variant="po-partial" className="tabular-nums">
                    Remaining: {remaining}
                  </Badge>
                </div>

                <div className="mt-2.5 space-y-1">
                  <div className="flex items-center justify-between text-xs tabular-nums text-secondary">
                    <span>
                      Received {line.quantity_received} / {line.quantity_ordered}
                    </span>
                    {parsedQuantity > 0 && !isOverReceiving && (
                      <span className="font-medium text-in-stock">
                        After receipt: {afterReceipt} / {line.quantity_ordered}
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        isOverReceiving
                          ? 'bg-out-of-stock'
                          : afterReceipt === line.quantity_ordered
                            ? 'bg-in-stock'
                            : 'bg-po-partial',
                      )}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <div className="min-w-28 flex-1">
                    <label
                      htmlFor={`received-quantity-${line.id}`}
                      className="mb-1 block text-xs font-medium text-secondary"
                    >
                      Receive qty (max {remaining})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={remaining}
                      step={1}
                      inputMode="numeric"
                      id={`received-quantity-${line.id}`}
                      aria-label={`Received quantity for ${product?.name ?? `Product ${line.product}`}, line ${index + 1}`}
                      aria-invalid={Boolean(lineError) || isOverReceiving}
                      aria-describedby={
                        lineError
                          ? `received-quantity-${line.id}-error`
                          : undefined
                      }
                      disabled={isPending}
                      className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15"
                      {...form.register(`lines.${index}.quantity`)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => fillLineRemaining(index)}
                  >
                    All ({remaining})
                  </Button>
                </div>

                {isOverReceiving && !lineError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-out-of-stock">
                    Cannot exceed outstanding quantity of {remaining}.
                  </p>
                )}
                {lineError && (
                  <p
                    id={`received-quantity-${line.id}-error`}
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-out-of-stock"
                  >
                    {lineError}
                  </p>
                )}

                {product?.tracks_serial === 1 && parsedQuantity > 0 && (
                  <div className="mt-3">
                    <SerialInput
                      id={`received-serials-${line.id}`}
                      label={`Serial numbers for ${product.name}`}
                      value={formLines[index]?.serials ?? []}
                      quantity={parsedQuantity}
                      onChange={(serials) =>
                        form.setValue(`lines.${index}.serials`, serials, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      error={
                        form.formState.errors.lines?.[index]?.serials?.message
                      }
                      disabled={isPending}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="hidden border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-[0.04em] text-muted md:table-header-group">
              <tr>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5 text-right">Ordered</th>
                <th className="px-4 py-2.5 text-right">Received</th>
                <th className="px-4 py-2.5 text-right">Outstanding</th>
                <th className="px-4 py-2.5">Received quantity</th>
              </tr>
            </thead>
            <tbody>
              {outstandingLines.map((line, index) => {
                const product = productById.get(line.product)
                const remaining = outstandingQuantity(line)
                const rawQuantity = formLines[index]?.quantity ?? ''
                const receivedQuantity = rawQuantity === '' ? 0 : Number(rawQuantity)
                const isOverReceiving =
                  Number.isFinite(receivedQuantity) && receivedQuantity > remaining
                const afterReceipt = Math.min(
                  line.quantity_ordered,
                  line.quantity_received + Math.max(0, receivedQuantity),
                )
                const lineError = form.formState.errors.lines?.[index]?.quantity?.message

                return (
                  <tr
                    key={line.id}
                    className={cn(
                      'block border-b border-border p-4 last:border-0 md:table-row md:p-0',
                      isOverReceiving && 'bg-out-of-stock-bg/30',
                    )}
                  >
                    <td className="block px-0 py-1 font-medium text-foreground md:table-cell md:px-4 md:py-3">
                      <span className="mr-2 text-xs uppercase text-muted md:hidden">
                        Product
                      </span>
                      <div className="inline-flex flex-wrap items-center gap-1.5">
                        <span>{product?.name ?? `Product ${line.product}`}</span>
                        {product?.tracks_serial === 1 && (
                          <Badge variant="info">Serial</Badge>
                        )}
                      </div>
                      {product?.sku && (
                        <span className="mt-0.5 block font-mono text-xs text-muted">
                          {product.sku}
                        </span>
                      )}
                    </td>
                    <td className="block px-0 py-1 tabular-nums text-secondary md:table-cell md:px-4 md:py-3 md:text-right">
                      <span className="mr-2 text-xs uppercase text-muted md:hidden">
                        Ordered
                      </span>
                      {line.quantity_ordered}
                    </td>
                    <td className="block px-0 py-1 tabular-nums text-secondary md:table-cell md:px-4 md:py-3 md:text-right">
                      <span className="mr-2 text-xs uppercase text-muted md:hidden">
                        Received
                      </span>
                      {line.quantity_received}
                    </td>
                    <td className="block px-0 py-1 font-semibold tabular-nums text-po-partial md:table-cell md:px-4 md:py-3 md:text-right">
                      <span className="mr-2 text-xs uppercase text-muted md:hidden">
                        Outstanding
                      </span>
                      {remaining}
                    </td>
                    <td className="block px-0 pt-3 md:table-cell md:px-4 md:py-3">
                      <label
                        htmlFor={`received-quantity-${line.id}`}
                        className="mb-1 block text-xs font-medium text-secondary md:hidden"
                      >
                        Received quantity
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={remaining}
                          step={1}
                          inputMode="numeric"
                          id={`received-quantity-${line.id}`}
                          aria-label={`Received quantity for ${product?.name ?? `Product ${line.product}`}, line ${index + 1}`}
                          aria-invalid={Boolean(lineError) || isOverReceiving}
                          aria-describedby={
                            lineError
                              ? `received-quantity-${line.id}-error`
                              : undefined
                          }
                          disabled={isPending}
                          className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15 md:w-28"
                          {...form.register(`lines.${index}.quantity`)}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => fillLineRemaining(index)}
                        >
                          All ({remaining})
                        </Button>
                      </div>
                      {receivedQuantity > 0 && !isOverReceiving && (
                        <p className="mt-1 text-xs tabular-nums text-in-stock">
                          After receipt: {afterReceipt} / {line.quantity_ordered}
                        </p>
                      )}
                      {isOverReceiving && !lineError && (
                        <p role="alert" className="mt-1 text-xs font-medium text-out-of-stock">
                          Cannot exceed outstanding quantity of {remaining}.
                        </p>
                      )}
                      {lineError && (
                        <p
                          id={`received-quantity-${line.id}-error`}
                          role="alert"
                          className="mt-1 max-w-52 text-xs font-medium text-out-of-stock"
                        >
                          {lineError}
                        </p>
                      )}
                      {product?.tracks_serial === 1 && receivedQuantity > 0 && (
                        <div className="mt-2">
                          <SerialInput
                            id={`received-serials-${line.id}`}
                            label={`Serial numbers for ${product.name}`}
                            value={formLines[index]?.serials ?? []}
                            quantity={receivedQuantity}
                            onChange={(serials) =>
                              form.setValue(
                                `lines.${index}.serials`,
                                serials,
                                {
                                  shouldDirty: true,
                                  shouldValidate: true,
                                },
                              )
                            }
                            error={
                              form.formState.errors.lines?.[index]?.serials
                                ?.message
                            }
                            disabled={isPending}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {form.formState.errors.lines?.root?.message && (
        <p role="alert" className="text-sm font-medium text-out-of-stock">
          {form.formState.errors.lines.root.message}
        </p>
      )}
      {form.formState.errors.lines?.message && (
        <p role="alert" className="text-sm font-medium text-out-of-stock">
          {form.formState.errors.lines.message}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <div>
          {onCancelRemainder && (
            <button
              type="button"
              disabled={isPending}
              onClick={onCancelRemainder}
              className="inline-flex h-10 items-center justify-center rounded-md border border-out-of-stock-border bg-out-of-stock-bg px-3.5 text-sm font-medium text-out-of-stock transition-colors hover:bg-rose-100 disabled:opacity-50"
            >
              {cancelRemainderLabel}
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending || !metadataReady}
          aria-busy={isPending || metadataLoading || undefined}
          aria-label={isPending ? 'Receiving stock...' : 'Receive stock'}
          className="h-10 w-44 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
        >
          {isPending ? (
            <span className="inline-flex items-center justify-center gap-2" role="status" aria-label="Receiving stock...">
              <Spinner decorative className="size-4 text-white" />
              <span>Receiving stock...</span>
            </span>
          ) : 'Receive stock'}
        </button>
      </div>
    </form>
  )
}

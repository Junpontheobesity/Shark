import { zodResolver } from '@hookform/resolvers/zod'
import { useQueries } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ErrorState, LoadingState } from '@/components/shared/QueryState'
import { Spinner } from '@/components/shared/Spinner'
import { Button } from '@/components/ui/button'
import { getProduct } from '@/features/products/api'
import { productKeys } from '@/features/products/hooks'
import type { ProductDetail } from '@/features/products/types'
import type { ReceiptLineInput } from '@/features/stock/types'
import { ApiError } from '@/lib/apiClient'
import { createReceiveSchema } from '../schemas'
import type { PurchaseOrderLine } from '../types'
import { formatReceiptConfirmDescription, outstandingQuantity } from '../utils'
import { ReceiveLineCard } from './ReceiveLineCard'
import { ReceiveLineRow } from './ReceiveLineRow'

interface ReceiveLineFormValue {
  quantity: string
  serials?: string[]
}

interface ReceiveFormValues {
  lines: ReceiveLineFormValue[]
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
  const submitButtonRef = useRef<HTMLButtonElement>(null)
  const [pendingLines, setPendingLines] = useState<ReceiptLineInput[] | null>(
    null,
  )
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
  const formLines = useWatch({ control: form.control, name: 'lines' }) ?? []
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

  function setLineSerials(index: number, serials: string[]) {
    form.setValue(`lines.${index}.serials`, serials, {
      shouldDirty: true,
      shouldValidate: true,
    })
  }

  function prepareReceipt(values: ReceiveFormValues) {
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

    setPendingLines(lines)
  }

  async function confirmSubmit() {
    if (isPending || !pendingLines) return

    setSubmitting(true)
    try {
      await onSubmit(pendingLines)
      setPendingLines(null)
    } catch (error) {
      setPendingLines(null)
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
      onSubmit={(event) => void form.handleSubmit(prepareReceipt)(event)}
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
          {outstandingLines.map((line, index) => (
            <ReceiveLineCard
              key={line.id}
              line={line}
              index={index}
              product={productById.get(line.product)}
              rawQuantity={formLines[index]?.quantity ?? ''}
              serials={formLines[index]?.serials ?? []}
              quantityError={form.formState.errors.lines?.[index]?.quantity?.message}
              serialsError={form.formState.errors.lines?.[index]?.serials?.message}
              disabled={isPending}
              quantityRegistration={form.register(`lines.${index}.quantity`)}
              onFillRemaining={() => fillLineRemaining(index)}
              onSerialsChange={(serials) => setLineSerials(index, serials)}
            />
          ))}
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
              {outstandingLines.map((line, index) => (
                <ReceiveLineRow
                  key={line.id}
                  line={line}
                  index={index}
                  product={productById.get(line.product)}
                  rawQuantity={formLines[index]?.quantity ?? ''}
                  serials={formLines[index]?.serials ?? []}
                  quantityError={form.formState.errors.lines?.[index]?.quantity?.message}
                  serialsError={form.formState.errors.lines?.[index]?.serials?.message}
                  disabled={isPending}
                  quantityRegistration={form.register(`lines.${index}.quantity`)}
                  onFillRemaining={() => fillLineRemaining(index)}
                  onSerialsChange={(serials) => setLineSerials(index, serials)}
                />
              ))}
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
              className="inline-flex h-10 items-center justify-center rounded-md border border-out-of-stock-border bg-out-of-stock-bg px-3.5 text-sm font-medium text-out-of-stock transition-colors hover:bg-out-of-stock-hover disabled:opacity-50"
            >
              {cancelRemainderLabel}
            </button>
          )}
        </div>
        <button
          ref={submitButtonRef}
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

      <ConfirmDialog
        open={pendingLines !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setPendingLines(null)
        }}
        onConfirm={() => void confirmSubmit()}
        title="Confirm stock receipt?"
        description={
          pendingLines ? formatReceiptConfirmDescription(pendingLines) : ''
        }
        confirmLabel="Confirm receipt"
        confirmDisabled={isPending}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          submitButtonRef.current?.focus()
        }}
      />
    </form>
  )
}

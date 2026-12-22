import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { useRef, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Spinner } from '@/components/shared/Spinner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useProductSearch } from '@/features/products/hooks'
import { ApiError } from '@/lib/apiClient'
import { AdjustLineRow } from '../components/AdjustLineRow'
import { mapStockApiError } from '../errorMapper'
import { useAdjustStock } from '../hooks'
import {
  adjustStockSchema,
  type AdjustStockFormInput,
  type AdjustStockFormValues,
} from '../schemas'
import type { AdjustmentLineInput } from '../types'
import { useRequestKey } from '../useRequestKey'
import {
  formatAdjustConfirmDescription,
  type AdjustConfirmLine,
} from '../utils'

interface PendingAdjustmentPayload {
  note: string
  lines: AdjustmentLineInput[]
  summaryLines: AdjustConfirmLine[]
}

function createInitialLine(): AdjustStockFormInput['lines'][number] {
  return {
    product: null,
    counted_quantity: '',
    serials: [],
  }
}

export function AdjustStockPage() {
  const [search, setSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [pendingPayload, setPendingPayload] =
    useState<PendingAdjustmentPayload | null>(null)
  const submitButtonRef = useRef<HTMLButtonElement>(null)
  const productSearch = useProductSearch(search)
  const adjust = useAdjustStock()
  const { requestKey, regenerateRequestKey } = useRequestKey()
  const form = useForm<AdjustStockFormInput, unknown, AdjustStockFormValues>({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: {
      note: '',
      lines: [createInitialLine()],
    },
  })
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'lines',
  })
  const watchedLines = useWatch({ control: form.control, name: 'lines' }) ?? []
  const products = productSearch.data?.results ?? []
  const pending = adjust.isPending || submitting

  function prepareAdjustment(values: AdjustStockFormValues) {
    if (pending) return

    const summaryLines: AdjustConfirmLine[] = []
    const lines: AdjustmentLineInput[] = values.lines.map((line) => {
      const delta = line.counted_quantity - line.product.quantity_on_hand
      const serials =
        line.product.tracks_serial === 1 && delta !== 0
          ? (line.serials ?? [])
              .map((serial) => serial.trim().toUpperCase())
              .filter(Boolean)
          : undefined
      summaryLines.push({
        product: line.product,
        counted_quantity: line.counted_quantity,
        serials,
      })
      return {
        product: line.product.id,
        counted_quantity: line.counted_quantity,
        ...(serials ? { serials } : {}),
      }
    })

    setPendingPayload({
      note: values.note,
      lines,
      summaryLines,
    })
  }

  async function confirmSubmit() {
    if (pending || !pendingPayload) return

    setSubmitting(true)
    try {
      await adjust.mutateAsync({
        request_key: requestKey,
        note: pendingPayload.note,
        lines: pendingPayload.lines,
      })
      setPendingPayload(null)
      regenerateRequestKey()
      toast.success('Stock adjustment posted.')
      form.reset({
        note: '',
        lines: [createInitialLine()],
      })
      setSearch('')
    } catch (error) {
      const submittedPayload = pendingPayload
      setPendingPayload(null)
      if (error instanceof ApiError) {
        const mapping = mapStockApiError(error, {
          getProductName: (productId) =>
            submittedPayload.summaryLines.find(
              (line) => line.product.id === productId,
            )?.product.name ??
            products.find((product) => product.id === productId)?.name,
          fieldNames: {
            note: 'note',
            lines: 'lines',
            serials: 'lines',
          },
          productField: 'lines',
        })
        for (const [field, message] of Object.entries(mapping.fieldErrors)) {
          if (field === 'note') {
            form.setError('note', { type: 'server', message })
          } else if (field === 'lines') {
            form.setError('lines', { type: 'server', message })
          }
        }
        if (mapping.unmappedMessage) {
          toast.error(mapping.unmappedMessage)
        }
      } else {
        toast.error('The stock adjustment could not be submitted.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const linesRootError =
    form.formState.errors.lines?.root?.message ??
    form.formState.errors.lines?.message

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Adjust stock
          </h1>
          <p className="mt-0.5 text-sm text-secondary">
            Admin-only correction workflow using physical counted quantities
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-md border border-po-ordered-border bg-po-ordered-bg px-2.5 py-1 text-xs font-medium text-po-ordered">
          <Lock aria-hidden="true" className="size-3.5" />
          Appends signed ledger entries
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-secondary">
        Past ledger rows are immutable and cannot be edited or reversed. Posting an
        adjustment records the delta between the current on-hand quantity and your
        physical count in <span className="font-mono">stock_transactions</span>.
      </div>

      <form
        aria-label="Adjust stock form"
        onSubmit={(event) => void form.handleSubmit(prepareAdjustment)(event)}
        noValidate
        aria-busy={pending}
        className="space-y-4 rounded-lg border border-border bg-surface p-4 sm:p-5"
      >
        <div className="max-w-2xl space-y-1.5">
          <label
            htmlFor="adjustment-note"
            className="text-xs font-medium text-secondary"
          >
            Note <span className="text-destructive">*</span>
          </label>
          <Textarea
            id="adjustment-note"
            aria-label="Note"
            rows={3}
            maxLength={500}
            placeholder="Reason for adjustment (e.g., Q4 physical cycle count variance)"
            disabled={pending}
            aria-invalid={Boolean(form.formState.errors.note)}
            {...form.register('note')}
          />
          {form.formState.errors.note && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {form.formState.errors.note.message}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Counted items</h2>
          {fields.map((field, index) => {
            const line = watchedLines[index]
            const lineError = form.formState.errors.lines?.[index]
            return (
              <AdjustLineRow
                key={field.id}
                index={index}
                product={line?.product ?? null}
                countedQuantity={line?.counted_quantity ?? ''}
                serials={line?.serials ?? []}
                products={products}
                search={search}
                isLoading={productSearch.isLoading}
                error={productSearch.error}
                disabled={pending}
                disableRemove={fields.length <= 1}
                productError={lineError?.product?.message}
                countedQuantityError={lineError?.counted_quantity?.message}
                serialsError={lineError?.serials?.message}
                onSearchChange={setSearch}
                onProductChange={(product) => {
                  form.setValue(`lines.${index}.product`, product, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                  form.setValue(
                    `lines.${index}.counted_quantity`,
                    String(product.quantity_on_hand),
                    { shouldDirty: true },
                  )
                  form.setValue(`lines.${index}.serials`, [], {
                    shouldDirty: true,
                  })
                  form.clearErrors('lines')
                }}
                onCountedQuantityChange={(value) => {
                  form.setValue(`lines.${index}.counted_quantity`, value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                  form.clearErrors('lines')
                }}
                onSerialsChange={(serials) => {
                  form.setValue(`lines.${index}.serials`, serials, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                  form.clearErrors('lines')
                }}
                onRemove={() => {
                  remove(index)
                  form.clearErrors('lines')
                }}
              />
            )
          })}

          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => append(createInitialLine())}
            >
              Add item
            </Button>
          </div>

          {linesRootError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {linesRootError}
            </p>
          )}
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <button
            ref={submitButtonRef}
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            aria-label={pending ? 'Posting adjustment...' : 'Post adjustment'}
            className="h-10 w-44 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {pending ? (
              <span
                className="inline-flex items-center justify-center gap-2"
                role="status"
                aria-label="Posting adjustment..."
              >
                <Spinner decorative className="size-4 text-white" />
                <span>Posting...</span>
              </span>
            ) : (
              'Post adjustment'
            )}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={pendingPayload !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setPendingPayload(null)
        }}
        onConfirm={() => void confirmSubmit()}
        title="Confirm stock adjustment?"
        description={
          pendingPayload
            ? formatAdjustConfirmDescription(pendingPayload.summaryLines)
            : ''
        }
        confirmLabel="Confirm adjustment"
        confirmDisabled={pending}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          submitButtonRef.current?.focus()
        }}
      />
    </section>
  )
}

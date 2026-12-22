import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Lock } from 'lucide-react'
import { toast } from 'sonner'
import { ProductPicker } from '@/components/shared/ProductPicker'
import { SerialInput } from '@/components/shared/SerialInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/shared/Spinner'
import { useProductSearch } from '@/features/products/hooks'
import { ApiError } from '@/lib/apiClient'
import type { Product } from '@/features/products/types'
import { mapStockApiError } from '../errorMapper'
import { useAdjustStock } from '../hooks'
import { adjustStockSchema } from '../schemas'
import { useRequestKey } from '../useRequestKey'

interface AdjustmentRowValue {
  key: string
  product: Product | null
  counted_quantity: string
  serials: string[]
}

interface AdjustNoteFormValues {
  note: string
}

function createInitialRow(key = 'adjust-line-1'): AdjustmentRowValue {
  return {
    key,
    product: null,
    counted_quantity: '',
    serials: [],
  }
}

export function AdjustStockPage() {
  const [search, setSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [rows, setRows] = useState<AdjustmentRowValue[]>([createInitialRow()])
  const [rowErrors, setRowErrors] = useState<
    Record<number, { product?: string; counted_quantity?: string; serials?: string }>
  >({})
  const [linesError, setLinesError] = useState('')
  const nextKey = useRef(1)
  const productSearch = useProductSearch(search)
  const adjust = useAdjustStock()
  const { requestKey, regenerateRequestKey } = useRequestKey()
  const form = useForm<AdjustNoteFormValues>({
    defaultValues: {
      note: '',
    },
  })
  const products = productSearch.data?.results ?? []
  const pending = adjust.isPending || submitting

  function updateRow(
    key: string,
    changes: Partial<Omit<AdjustmentRowValue, 'key'>>,
  ) {
    setRowErrors({})
    setLinesError('')
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...changes } : row)),
    )
  }

  function addRow() {
    nextKey.current += 1
    setRows((current) => [
      ...current,
      createInitialRow(`adjust-line-${nextKey.current}`),
    ])
  }

  function removeRow(key: string) {
    setRowErrors({})
    setLinesError('')
    setRows((current) => current.filter((row) => row.key !== key))
  }

  async function submit(values: AdjustNoteFormValues) {
    if (pending) return

    form.clearErrors()
    setRowErrors({})
    setLinesError('')

    const candidateLines = rows.map((row) => ({
      product: row.product,
      counted_quantity:
        row.counted_quantity.trim() === ''
          ? Number.NaN
          : Number(row.counted_quantity),
      serials: row.serials,
    }))

    const validation = adjustStockSchema.safeParse({
      note: values.note,
      lines: candidateLines,
    })

    if (!validation.success) {
      const nextRowErrors: Record<
        number,
        { product?: string; counted_quantity?: string; serials?: string }
      > = {}

      for (const issue of validation.error.issues) {
        if (issue.path[0] === 'note') {
          form.setError('note', { type: 'validation', message: issue.message })
        } else if (issue.path[0] === 'lines') {
          if (typeof issue.path[1] === 'number') {
            const index = issue.path[1]
            const field = issue.path[2]
            nextRowErrors[index] = nextRowErrors[index] ?? {}
            if (field === 'product') {
              nextRowErrors[index].product = issue.message
            } else if (field === 'counted_quantity') {
              nextRowErrors[index].counted_quantity = issue.message
            } else if (field === 'serials') {
              nextRowErrors[index].serials = issue.message
            } else {
              nextRowErrors[index].counted_quantity = issue.message
            }
          } else {
            setLinesError(issue.message)
          }
        }
      }

      setRowErrors(nextRowErrors)
      return
    }

    setSubmitting(true)
    try {
      await adjust.mutateAsync({
        request_key: requestKey,
        note: validation.data.note,
        lines: validation.data.lines.map((line) => {
          const delta = line.counted_quantity - line.product.quantity_on_hand
          return {
            product: line.product.id,
            counted_quantity: line.counted_quantity,
            ...(line.product.tracks_serial === 1 && delta !== 0
              ? {
                  serials: (line.serials ?? [])
                    .map((serial) => serial.trim().toUpperCase())
                    .filter(Boolean),
                }
              : {}),
          }
        }),
      })
      regenerateRequestKey()
      toast.success('Stock adjustment posted.')
      form.reset({ note: '' })
      setRows([createInitialRow('adjust-line-1')])
      nextKey.current = 1
      setSearch('')
    } catch (error) {
      if (error instanceof ApiError) {
        const mapping = mapStockApiError(error, {
          getProductName: (productId) =>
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
            setLinesError(message)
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
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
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
          {rows.map((row, index) => {
            const productId = `adjust-item-${index + 1}-product`
            const countedId = `adjust-item-${index + 1}-counted`
            const serialId = `adjust-item-${index + 1}-serials`
            const hasCount = row.counted_quantity.trim() !== ''
            const parsedCount = hasCount ? Number(row.counted_quantity) : null
            const delta =
              row.product && parsedCount !== null && Number.isFinite(parsedCount)
                ? parsedCount - row.product.quantity_on_hand
                : null
            const errors = rowErrors[index]

            return (
              <div
                key={row.key}
                role="group"
                aria-label={`Adjustment line ${index + 1}`}
                className="grid gap-3 rounded-lg border border-border bg-surface-subtle/40 p-3 sm:grid-cols-[minmax(0,2fr)_7rem_9rem_7rem_auto] sm:items-end"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor={productId}
                    className="text-xs font-medium text-secondary"
                  >
                    Product
                  </label>
                  <ProductPicker
                    id={productId}
                    products={products}
                    value={row.product}
                    search={search}
                    onValueChange={(product) =>
                      updateRow(row.key, {
                        product,
                        counted_quantity: String(product.quantity_on_hand),
                        serials: [],
                      })
                    }
                    onSearchChange={setSearch}
                    isLoading={productSearch.isLoading}
                    error={productSearch.error}
                    disabled={pending}
                    ariaInvalid={Boolean(errors?.product)}
                  />
                  {errors?.product && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.product}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-secondary">On hand</p>
                  <div className="flex h-10 items-center rounded-md border border-border bg-surface-subtle px-3 text-sm font-medium tabular-nums text-foreground">
                    {row.product ? row.product.quantity_on_hand : '—'}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={countedId}
                    className="text-xs font-medium text-secondary"
                  >
                    Counted qty
                  </label>
                  <Input
                    id={countedId}
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    aria-label={`Counted quantity for line ${index + 1}`}
                    aria-invalid={Boolean(errors?.counted_quantity)}
                    disabled={pending}
                    className="tabular-nums"
                    value={row.counted_quantity}
                    onChange={(event) =>
                      updateRow(row.key, {
                        counted_quantity: event.currentTarget.value,
                      })
                    }
                  />
                  {errors?.counted_quantity && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.counted_quantity}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-secondary">Delta</p>
                  <div
                    aria-label={`Delta for line ${index + 1}`}
                    className={`flex h-10 items-center rounded-md border px-3 font-mono text-sm font-semibold tabular-nums ${
                      delta === null
                        ? 'border-border bg-surface-subtle text-muted'
                        : delta > 0
                          ? 'border-in-stock-border bg-in-stock-bg text-in-stock'
                          : delta < 0
                            ? 'border-out-of-stock-border bg-out-of-stock-bg text-out-of-stock'
                            : 'border-border bg-surface-subtle text-secondary'
                    }`}
                  >
                    {delta === null ? '—' : delta > 0 ? `+${delta}` : String(delta)}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`Remove adjustment line ${index + 1}`}
                  disabled={pending || rows.length <= 1}
                  onClick={() => removeRow(row.key)}
                  className="justify-self-start text-destructive hover:bg-out-of-stock-bg hover:text-out-of-stock sm:justify-self-end"
                >
                  Remove
                </Button>

                {row.product?.tracks_serial === 1 && delta !== null && delta !== 0 && (
                  <SerialInput
                    id={serialId}
                    label={`Serial numbers for adjustment line ${index + 1}`}
                    value={row.serials}
                    quantity={Math.abs(delta)}
                    helperText={
                      delta > 0
                        ? 'New serials to add into stock'
                        : 'Existing IN_STOCK serials to remove'
                    }
                    onChange={(serials) => updateRow(row.key, { serials })}
                    error={errors?.serials}
                    disabled={pending}
                  />
                )}
              </div>
            )
          })}

          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={addRow}
            >
              Add item
            </Button>
          </div>

          {linesError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {linesError}
            </p>
          )}
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <button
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
    </section>
  )
}

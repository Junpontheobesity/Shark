import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import {
  LineItemsEditor,
  type LineItemValue,
} from '@/components/shared/LineItemsEditor'
import { useProductSearch } from '@/features/products/hooks'
import { ApiError } from '@/lib/apiClient'
import { mapStockApiError } from '../errorMapper'
import { useIssueStock } from '../hooks'
import { issueStockSchema } from '../schemas'
import { useRequestKey } from '../useRequestKey'
import { Spinner } from '@/components/shared/Spinner'

interface IssueReasonFormValues {
  reason_code: string
}

function initialLine(): LineItemValue {
  return { key: 'issue-line-1', product: null, quantity: 1 }
}

export function IssueStockPage() {
  const [search, setSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [lineErrors, setLineErrors] = useState<Record<number, string>>({})
  const [lineValidationError, setLineValidationError] = useState('')
  const [lines, setLines] = useState<LineItemValue[]>([initialLine()])
  const productSearch = useProductSearch(search)
  const issue = useIssueStock()
  const { requestKey, regenerateRequestKey } = useRequestKey()
  const form = useForm<IssueReasonFormValues>({
    defaultValues: {
      reason_code: '',
    },
  })
  const products = productSearch.data?.results ?? []

  function updateLines(nextLines: LineItemValue[]) {
    setLineErrors({})
    setLineValidationError('')
    setLines(nextLines)
  }

  async function submit(values: IssueReasonFormValues) {
    if (issue.isPending || submitting) return

    form.clearErrors()
    setLineErrors({})
    setLineValidationError('')

    const validation = issueStockSchema.safeParse({
      reason_code: values.reason_code,
      lines,
    })
    if (!validation.success) {
      for (const issue of validation.error.issues) {
        if (issue.path[0] === 'reason_code') {
          form.setError('reason_code', {
            type: 'validation',
            message: issue.message,
          })
        } else if (issue.path[0] === 'lines') {
          if (typeof issue.path[1] === 'number') {
            setLineErrors((current) => ({
              ...current,
              [issue.path[1] as number]: issue.message,
            }))
          } else {
            setLineValidationError(issue.message)
          }
        }
      }
      return
    }

    setSubmitting(true)
    try {
      await issue.mutateAsync({
        request_key: requestKey,
        reason_code: validation.data.reason_code,
        lines: lines
          .filter((line) => line.product !== null)
          .map((line) => {
            const product = line.product!
            return {
              product: product.id,
              quantity: line.quantity,
              ...(product.tracks_serial === 1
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
      toast.success('Stock issued.')
      form.reset({
        reason_code: '',
      })
      setLines([initialLine()])
      setSearch('')
    } catch (error) {
      if (error instanceof ApiError) {
        const mapping = mapStockApiError(error, {
          getProductName: (productId) =>
            products.find((product) => product.id === productId)?.name,
          fieldNames: {
            reason_code: 'reason_code',
            lines: 'lines',
            serials: 'lines',
          },
          productField: 'lines',
        })

        if (error.code === 'insufficient_stock') {
          const productId = Number(error.details.product_id)
          const lineIndex = lines.findIndex(
            (line) => line.product?.id === productId,
          )
          setLineErrors({
            [lineIndex >= 0 ? lineIndex : 0]:
              mapping.fieldErrors.lines,
          })
        } else {
          for (const [field, message] of Object.entries(mapping.fieldErrors)) {
            if (field === 'reason_code') {
              form.setError('reason_code', { type: 'server', message })
            } else if (field === 'lines') {
              setLineValidationError(message)
            }
          }
        }

        if (mapping.unmappedMessage) {
          toast.error(mapping.unmappedMessage)
        }
      } else {
        toast.error('The stock issue could not be submitted.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Issue stock
        </h1>
        <p className="mt-0.5 text-sm text-secondary">
          Record outbound stock leaving the warehouse with a mandatory reason
        </p>
      </div>

      <form
        aria-label="Issue stock form"
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
        noValidate
        aria-busy={issue.isPending || submitting}
        className="space-y-4 rounded-lg border border-border bg-surface p-4 sm:p-5"
      >
        <div className="max-w-md space-y-1.5">
          <label
            htmlFor="issue-reason"
            className="text-xs font-medium text-secondary"
          >
            Reason <span className="text-destructive">*</span>
          </label>
          <select
            id="issue-reason"
            aria-label="Reason"
            disabled={issue.isPending || submitting}
            className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15"
            {...form.register('reason_code')}
          >
            <option value="">Select a reason</option>
            <option value="SALE">Sale</option>
            <option value="DAMAGED_LOST">Damaged or lost</option>
            <option value="RETURN_TO_SUPPLIER">Return to supplier</option>
            <option value="INTERNAL_USE">Internal use</option>
          </select>
          {form.formState.errors.reason_code && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {form.formState.errors.reason_code.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">Line items</h2>
          <LineItemsEditor
            value={lines}
            onChange={updateLines}
            products={products}
            search={search}
            onSearchChange={setSearch}
            isLoading={productSearch.isLoading}
            error={productSearch.error}
            showOnHand
            lineErrors={lineErrors}
            disabled={issue.isPending || submitting}
          />
          {lineValidationError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {lineValidationError}
            </p>
          )}
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <button
            type="submit"
            disabled={issue.isPending || submitting}
            aria-busy={issue.isPending || submitting || undefined}
            aria-label={issue.isPending || submitting ? 'Issuing stock...' : 'Issue stock'}
            className="h-10 w-36 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {issue.isPending || submitting ? (
              <span className="inline-flex items-center justify-center gap-2" role="status" aria-label="Issuing stock...">
                <Spinner decorative className="size-4 text-white" />
                <span>Issuing stock...</span>
              </span>
            ) : 'Issue stock'}
          </button>
        </div>
      </form>
    </section>
  )
}

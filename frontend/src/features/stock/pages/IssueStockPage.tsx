import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import {
  LineItemsEditor,
  type LineItemValue,
} from '@/components/LineItemsEditor'
import { useProductSearch } from '@/features/products/hooks'
import { ApiError } from '@/types/auth'
import { mapStockApiError } from '../errorMapper'
import { useIssueStock } from '../hooks'
import { issueStockSchema } from '../schemas'
import { useRequestKey } from '../useRequestKey'
import { Spinner } from '@/components/ui/xevrion-loader-set'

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
          .map((line) => ({
            product: line.product!.id,
            quantity: line.quantity,
          })),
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
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Issue stock</h1>

      <form
        aria-label="Issue stock form"
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
        noValidate
        aria-busy={issue.isPending || submitting}
        className="space-y-4"
      >
        <div className="max-w-md space-y-1.5">
          <label
            htmlFor="issue-reason"
            className="text-sm font-medium text-slate-800"
          >
            Reason
          </label>
          <select
            id="issue-reason"
            aria-label="Reason"
            disabled={issue.isPending || submitting}
            className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950"
            {...form.register('reason_code')}
          >
            <option value="">Select a reason</option>
            <option value="SALE">Sale</option>
            <option value="DAMAGED_LOST">Damaged or lost</option>
            <option value="RETURN_TO_SUPPLIER">Return to supplier</option>
            <option value="INTERNAL_USE">Internal use</option>
          </select>
          {form.formState.errors.reason_code && (
            <p role="alert" className="text-xs text-red-700">
              {form.formState.errors.reason_code.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-800">Line items</h2>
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
          />
          {lineValidationError && (
            <p role="alert" className="text-sm text-red-700">
              {lineValidationError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={issue.isPending || submitting}
          aria-busy={issue.isPending || submitting || undefined}
          aria-label={issue.isPending || submitting ? 'Issuing stock...' : 'Issue stock'}
          className="h-11 w-36 rounded-md bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {issue.isPending || submitting ? (
            <span className="inline-flex items-center gap-2" role="status" aria-label="Issuing stock...">
              <Spinner decorative className="size-4 text-white" />
              <span>Issuing stock...</span>
            </span>
          ) : 'Issue stock'}
        </button>
      </form>
    </section>
  )
}

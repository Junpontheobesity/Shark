import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { Spinner } from '@/components/shared/Spinner'
import { Button } from '@/components/ui/button'
import { useProductSearch } from '@/features/products/hooks'
import { ApiError } from '@/lib/apiClient'
import { IssueLineRow } from '../components/IssueLineRow'
import { mapStockApiError } from '../errorMapper'
import { useIssueStock } from '../hooks'
import {
  issueStockSchema,
  type IssueStockFormInput,
  type IssueStockFormValues,
} from '../schemas'
import { useRequestKey } from '../useRequestKey'

function createInitialLine(): IssueStockFormInput['lines'][number] {
  return { product: null, quantity: 1, serials: [] }
}

export function IssueStockPage() {
  const [search, setSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const productSearch = useProductSearch(search)
  const issue = useIssueStock()
  const { requestKey, regenerateRequestKey } = useRequestKey()
  const form = useForm<IssueStockFormInput, unknown, IssueStockFormValues>({
    resolver: zodResolver(issueStockSchema),
    defaultValues: {
      reason_code: '',
      lines: [createInitialLine()],
    },
  })
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'lines',
  })
  const watchedLines = useWatch({ control: form.control, name: 'lines' }) ?? []
  const products = productSearch.data?.results ?? []
  const pending = issue.isPending || submitting

  async function submit(values: IssueStockFormValues) {
    if (pending) return

    setSubmitting(true)
    try {
      await issue.mutateAsync({
        request_key: requestKey,
        reason_code: values.reason_code,
        lines: values.lines.map((line) => ({
          product: line.product.id,
          quantity: line.quantity,
          ...(line.product.tracks_serial === 1
            ? {
                serials: (line.serials ?? [])
                  .map((serial) => serial.trim().toUpperCase())
                  .filter(Boolean),
              }
            : {}),
        })),
      })
      regenerateRequestKey()
      toast.success('Stock issued.')
      form.reset({
        reason_code: '',
        lines: [createInitialLine()],
      })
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
          const lineIndex = values.lines.findIndex(
            (line) => line.product.id === productId,
          )
          form.setError(`lines.${lineIndex >= 0 ? lineIndex : 0}.quantity`, {
            type: 'server',
            message: mapping.fieldErrors.lines,
          })
        } else {
          for (const [field, message] of Object.entries(mapping.fieldErrors)) {
            if (field === 'reason_code') {
              form.setError('reason_code', { type: 'server', message })
            } else if (field === 'lines') {
              form.setError('lines', { type: 'server', message })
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

  const linesRootError =
    form.formState.errors.lines?.root?.message ??
    form.formState.errors.lines?.message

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
        aria-busy={pending}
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
            disabled={pending}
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
          <div className="space-y-3">
            {fields.map((field, index) => {
              const line = watchedLines[index]
              const lineError = form.formState.errors.lines?.[index]
              return (
                <IssueLineRow
                  key={field.id}
                  index={index}
                  product={line?.product ?? null}
                  quantity={line?.quantity ?? 1}
                  serials={line?.serials ?? []}
                  products={products}
                  search={search}
                  isLoading={productSearch.isLoading}
                  error={productSearch.error}
                  disabled={pending}
                  productError={lineError?.product?.message}
                  quantityError={lineError?.quantity?.message}
                  serialsError={lineError?.serials?.message}
                  onSearchChange={setSearch}
                  onProductChange={(product) => {
                    form.setValue(`lines.${index}.product`, product, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                    form.setValue(`lines.${index}.serials`, [], {
                      shouldDirty: true,
                    })
                    form.clearErrors('lines')
                  }}
                  onQuantityChange={(quantity) => {
                    form.setValue(`lines.${index}.quantity`, quantity, {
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
          </div>
          {linesRootError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {linesRootError}
            </p>
          )}
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            aria-label={pending ? 'Issuing stock...' : 'Issue stock'}
            className="h-10 w-36 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {pending ? (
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

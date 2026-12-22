import type { UseFormRegister } from 'react-hook-form'
import { ErrorState } from '@/components/shared/QueryState'
import type { PurchaseOrderFormValues } from '../schemas'

interface SupplierOption {
  id: number
  name: string
}

interface PurchaseOrderHeaderFieldsProps {
  register: UseFormRegister<PurchaseOrderFormValues>
  pending: boolean
  supplierOptions: SupplierOption[]
  suppliersLoading: boolean
  hasSuppliersData: boolean
  supplierLoadFailed: boolean
  noActiveSuppliers: boolean
  onRetrySuppliers: () => void
  supplierError?: string
  expectedDateError?: string
}

export function PurchaseOrderHeaderFields({
  register,
  pending,
  supplierOptions,
  suppliersLoading,
  hasSuppliersData,
  supplierLoadFailed,
  noActiveSuppliers,
  onRetrySuppliers,
  supplierError,
  expectedDateError,
}: PurchaseOrderHeaderFieldsProps) {
  const supplierDescriptionIds = [
    supplierError ? 'supplier-error' : undefined,
    suppliersLoading ? 'supplier-loading' : undefined,
    supplierLoadFailed ? 'supplier-load-error' : undefined,
    noActiveSuppliers ? 'supplier-empty' : undefined,
  ]
    .filter((id): id is string => Boolean(id))
    .join(' ')

  return (
    <>
      <label className="grid max-w-md gap-1.5 text-xs font-medium text-secondary">
        Supplier
        <select
          id="supplier"
          aria-label="Supplier"
          aria-invalid={Boolean(supplierError)}
          aria-describedby={supplierDescriptionIds || undefined}
          {...register('supplier')}
          disabled={
            pending ||
            suppliersLoading ||
            (!hasSuppliersData && supplierLoadFailed) ||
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
      {suppliersLoading && (
        <p id="supplier-loading" role="status" className="text-sm text-secondary">
          Loading suppliers...
        </p>
      )}
      {supplierLoadFailed && (
        <div id="supplier-load-error">
          <ErrorState
            message="Active suppliers could not be loaded."
            onRetry={onRetrySuppliers}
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
            {...register('order_date')}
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
            {...register('expected_date')}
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
          {...register('notes')}
          disabled={pending}
          className="min-h-24 rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15"
        />
      </label>
    </>
  )
}

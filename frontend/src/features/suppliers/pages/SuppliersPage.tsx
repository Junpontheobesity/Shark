import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import type { Supplier } from '../types'
import { useSuppliers } from '../hooks'
import { SupplierDialog } from '../components/SupplierDialog'

const statusFilters: Array<{ value: string; label: string }> = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

function parsePositivePage(value: string | null): number {
  const page = Number(value ?? '1')
  return Number.isInteger(page) && page > 0 ? page : 1
}

export function SuppliersPage() {
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = searchParams.get('is_active') ?? ''
  const isActive =
    status === 'true' ? true : status === 'false' ? false : undefined
  const page = parsePositivePage(searchParams.get('page'))
  const pageSize = 20
  const suppliers = useSuppliers({
    is_active: isActive,
    page,
    page_size: pageSize,
  })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedSupplier, setSelectedSupplier] =
    useState<Supplier | null>(null)

  function changePage(nextPage: number) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('page', String(nextPage))
        return next
      },
      { replace: true },
    )
  }

  function openCreate() {
    setSelectedSupplier(null)
    setDialogOpen(true)
  }

  function openEdit(supplier: Supplier) {
    setSelectedSupplier(supplier)
    setDialogOpen(true)
  }

  function setActiveFilter(value: string) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set('is_active', value)
        else next.delete('is_active')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  const columns: readonly DataTableColumn<Supplier>[] = [
    {
      id: 'name',
      header: 'Name',
      cell: (supplier) => (
        <span className="font-medium text-foreground">{supplier.name}</span>
      ),
    },
    {
      id: 'contact_person',
      header: 'Contact',
      cell: (supplier) => (
        <span className="text-secondary">{supplier.contact_person || '-'}</span>
      ),
    },
    {
      id: 'phone',
      header: 'Phone',
      cell: (supplier) => (
        <span className="tabular-nums text-secondary">{supplier.phone || '-'}</span>
      ),
    },
    {
      id: 'email',
      header: 'Email',
      cell: (supplier) => (
        <span className="text-secondary">{supplier.email || '-'}</span>
      ),
    },
    {
      id: 'address',
      header: 'Address',
      cell: (supplier) => (
        <span className="text-secondary">{supplier.address || '-'}</span>
      ),
    },
    {
      id: 'is_active',
      header: 'Status',
      cell: (supplier) => (
        <StatusBadge status={supplier.is_active ? 'Active' : 'Inactive'} />
      ),
    },
    ...(role === 'admin'
      ? [
          {
            id: 'actions',
            header: 'Actions',
            cell: (supplier: Supplier) => (
              <button
                type="button"
                aria-label={`Edit ${supplier.name}`}
                onClick={() => openEdit(supplier)}
                className="inline-flex min-h-8 items-center justify-center rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Edit
              </button>
            ),
          },
        ]
      : []),
  ]

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Suppliers
          </h1>
          <p className="mt-0.5 text-sm text-secondary">
            Approved vendors for purchase orders and stock receipts
          </p>
        </div>
        {role === 'admin' && (
          <Button size="sm" onClick={openCreate}>
            <Plus aria-hidden="true" className="size-4" />
            New supplier
          </Button>
        )}
      </div>

      <div
        role="group"
        aria-label="Filter suppliers by status"
        className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
      >
        {statusFilters.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={status === filter.value}
            onClick={() => setActiveFilter(filter.value)}
            className={`min-h-8 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              status === filter.value
                ? 'border border-border bg-surface text-foreground shadow-xs'
                : 'border border-transparent text-muted hover:text-foreground'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={suppliers.data?.results ?? []}
        getRowId={(supplier) => supplier.id}
        page={page}
        pageSize={pageSize}
        total={suppliers.data?.count ?? 0}
        sort={null}
        onPageChange={changePage}
        onSortChange={() => undefined}
        isLoading={suppliers.isLoading}
        onRetry={() => void suppliers.refetch()}
        error={suppliers.error ? 'Suppliers could not be loaded.' : undefined}
        emptyMessage="No suppliers found."
      />
      {role === 'admin' && (
        <SupplierDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          supplier={selectedSupplier}
        />
      )}
    </section>
  )
}

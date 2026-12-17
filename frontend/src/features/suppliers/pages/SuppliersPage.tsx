import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { useAuth } from '@/features/auth/useAuth'
import type { Supplier } from '@/types/supplier'
import { useSuppliers } from '../hooks'
import { SupplierDialog } from '../components/SupplierDialog'

export function SuppliersPage() {
  const { role } = useAuth()
  const [searchParams] = useSearchParams()
  const status = searchParams.get('is_active')
  const isActive =
    status === 'true' ? true : status === 'false' ? false : undefined
  const suppliers = useSuppliers({ is_active: isActive, page_size: 20 })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedSupplier, setSelectedSupplier] =
    useState<Supplier | null>(null)

  function openCreate() {
    setSelectedSupplier(null)
    setDialogOpen(true)
  }

  function openEdit(supplier: Supplier) {
    setSelectedSupplier(supplier)
    setDialogOpen(true)
  }

  const columns: readonly DataTableColumn<Supplier>[] = [
    { id: 'name', header: 'Name', cell: (supplier) => supplier.name },
    {
      id: 'contact_person',
      header: 'Contact',
      cell: (supplier) => supplier.contact_person || '-',
    },
    {
      id: 'phone',
      header: 'Phone',
      cell: (supplier) => supplier.phone || '-',
    },
    {
      id: 'email',
      header: 'Email',
      cell: (supplier) => supplier.email || '-',
    },
    {
      id: 'address',
      header: 'Address',
      cell: (supplier) => supplier.address || '-',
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
                className="text-sm font-medium text-slate-700 underline-offset-4 hover:underline"
              >
                Edit
              </button>
            ),
          },
        ]
      : []),
  ]

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">Suppliers</h1>
        {role === 'admin' && (
          <button
            type="button"
            onClick={openCreate}
            className="h-11 rounded-md bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-800"
          >
            New
          </button>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={suppliers.data?.results ?? []}
        getRowId={(supplier) => supplier.id}
        page={1}
        pageSize={20}
        total={suppliers.data?.count ?? 0}
        sort={null}
        onPageChange={() => undefined}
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

import { Link, useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { useAuth } from '@/features/auth/useAuth'
import { usePurchaseOrders } from '../hooks'
import type { PurchaseOrder, PurchaseOrderStatus } from '../types'

const statuses: readonly PurchaseOrderStatus[] = [
  'DRAFT',
  'ORDERED',
  'PARTIALLY_RECEIVED',
  'RECEIVED',
  'CANCELLED',
]

export function PurchaseOrdersListPage() {
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number(searchParams.get('page') || 1))
  const pageSize = 20
  const statusParam = searchParams.get('status')
  const status = statuses.includes(statusParam as PurchaseOrderStatus)
    ? (statusParam as PurchaseOrderStatus)
    : undefined
  const supplierParam = searchParams.get('supplier')
  const supplier = supplierParam ? Number(supplierParam) : undefined
  const purchaseOrders = usePurchaseOrders({
    page,
    page_size: pageSize,
    status,
    supplier,
  })

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setSearchParams(next)
  }

  const columns: readonly DataTableColumn<PurchaseOrder>[] = [
    {
      id: 'po_number',
      header: 'PO number',
      cell: (purchaseOrder) => (
        <Link
          to={`/purchase-orders/${purchaseOrder.id}`}
          className="font-medium text-slate-900 underline-offset-4 hover:underline"
        >
          {purchaseOrder.po_number}
        </Link>
      ),
    },
    {
      id: 'supplier',
      header: 'Supplier',
      cell: (purchaseOrder) => `Supplier ${purchaseOrder.supplier}`,
    },
    {
      id: 'status',
      header: 'Status',
      cell: (purchaseOrder) => (
        <StatusBadge status={purchaseOrder.status} showDot />
      ),
    },
    {
      id: 'order_date',
      header: 'Order date',
      cell: (purchaseOrder) => purchaseOrder.order_date || '-',
    },
    {
      id: 'expected_date',
      header: 'Expected',
      cell: (purchaseOrder) => purchaseOrder.expected_date || '-',
    },
    {
      id: 'lines',
      header: 'Lines',
      align: 'right',
      cell: (purchaseOrder) => String(purchaseOrder.lines.length),
    },
  ]

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">Purchase orders</h1>
        {role === 'admin' && (
          <Link
            to="/purchase-orders/new"
            className="h-11 rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            New purchase order
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Status
          <select
            value={status ?? ''}
            onChange={(event) => updateParam('status', event.currentTarget.value)}
            className="h-11 min-w-44 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">All statuses</option>
            {statuses.map((statusValue) => (
              <option key={statusValue} value={statusValue}>
                {statusValue.replaceAll('_', ' ').toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Supplier ID
          <input
            type="number"
            min={1}
            value={supplierParam ?? ''}
            onChange={(event) =>
              updateParam('supplier', event.currentTarget.value)
            }
            className="h-11 min-w-36 rounded-md border border-slate-300 bg-white px-3 text-sm"
            placeholder="All suppliers"
          />
        </label>
      </div>

      <DataTable
        columns={columns}
        rows={purchaseOrders.data?.results ?? []}
        getRowId={(purchaseOrder) => purchaseOrder.id}
        page={page}
        pageSize={pageSize}
        total={purchaseOrders.data?.count ?? 0}
        sort={null}
        onPageChange={(nextPage) =>
          setSearchParams({
            ...Object.fromEntries(searchParams),
            page: String(nextPage),
          })
        }
        onSortChange={() => undefined}
        isLoading={purchaseOrders.isLoading}
        onRetry={() => void purchaseOrders.refetch()}
        error={
          purchaseOrders.error
            ? 'Purchase orders could not be loaded.'
            : undefined
        }
        emptyMessage="No purchase orders found."
      />
    </section>
  )
}

import { Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatCurrency } from '@/lib/formatters'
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

const statusLabels: Record<PurchaseOrderStatus, string> = {
  DRAFT: 'Draft',
  ORDERED: 'Ordered',
  PARTIALLY_RECEIVED: 'Partial',
  RECEIVED: 'Received',
  CANCELLED: 'Cancelled',
}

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
          className="font-mono text-xs font-semibold text-foreground underline-offset-4 hover:underline"
        >
          {purchaseOrder.po_number}
        </Link>
      ),
    },
    {
      id: 'supplier',
      header: 'Supplier',
      cell: (purchaseOrder) => (
        <span className="text-foreground">
          {purchaseOrder.supplier_name}
        </span>
      ),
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
      cell: (purchaseOrder) => (
        <span className="tabular-nums text-secondary">
          {purchaseOrder.order_date || '-'}
        </span>
      ),
    },
    {
      id: 'expected_date',
      header: 'Expected',
      cell: (purchaseOrder) => (
        <span className="tabular-nums text-secondary">
          {purchaseOrder.expected_date || '-'}
        </span>
      ),
    },
    {
      id: 'lines',
      header: 'Lines',
      align: 'right',
      cell: (purchaseOrder) => (
        <span className="font-medium tabular-nums">
          {purchaseOrder.line_count}
        </span>
      ),
    },
    {
      id: 'outstanding_quantity',
      header: 'Outstanding',
      align: 'right',
      cell: (purchaseOrder) => (
        <span className="font-medium tabular-nums text-foreground">
          {purchaseOrder.outstanding_quantity}
        </span>
      ),
    },
    {
      id: 'total_cost',
      header: 'Total cost',
      align: 'right',
      cell: (purchaseOrder) => (
        <span className="tabular-nums text-foreground">
          {formatCurrency(purchaseOrder.total_cost)}
        </span>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <PageHeader
        title="Purchase orders"
        description="Supplier orders from draft through receipt and cancellation"
        actions={
          role === 'admin' ? (
            <Link
              to="/purchase-orders/new"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Plus aria-hidden="true" className="size-4" />
              New purchase order
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between">
        <div
          role="group"
          aria-label="Filter by status"
          className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-surface-subtle p-1"
        >
          <button
            type="button"
            aria-pressed={!status}
            onClick={() => updateParam('status', '')}
            className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              !status
                ? 'border border-border bg-surface text-foreground shadow-xs'
                : 'border border-transparent text-muted hover:text-foreground'
            }`}
          >
            All
          </button>
          {statuses.map((statusValue) => (
            <button
              key={statusValue}
              type="button"
              aria-pressed={status === statusValue}
              onClick={() => updateParam('status', statusValue)}
              className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                status === statusValue
                  ? 'border border-border bg-surface text-foreground shadow-xs'
                  : 'border border-transparent text-muted hover:text-foreground'
              }`}
            >
              {statusLabels[statusValue]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-xs font-medium text-secondary">
            Status
            <select
              value={status ?? ''}
              onChange={(event) => updateParam('status', event.currentTarget.value)}
              className="h-9 min-w-40 rounded-md border border-border-strong bg-surface px-2.5 text-sm text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15"
            >
              <option value="">All statuses</option>
              {statuses.map((statusValue) => (
                <option key={statusValue} value={statusValue}>
                  {statusValue.replaceAll('_', ' ').toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-secondary">
            Supplier ID
            <input
              type="number"
              min={1}
              value={supplierParam ?? ''}
              onChange={(event) =>
                updateParam('supplier', event.currentTarget.value)
              }
              className="h-9 min-w-32 rounded-md border border-border-strong bg-surface px-2.5 text-sm tabular-nums text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15"
              placeholder="All suppliers"
            />
          </label>
        </div>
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

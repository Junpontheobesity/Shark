import { useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatDateTime } from '@/lib/formatters'
import { useProductSerials } from '../hooks'
import type { ProductSerial, ProductSerialStatus } from '../types'

const pageSize = 20

const statusFilters: ReadonlyArray<{ value: '' | ProductSerialStatus; label: string }> = [
  { value: '', label: 'All' },
  { value: 'IN_STOCK', label: 'In Stock' },
  { value: 'OUT', label: 'Out' },
]

function parsePositivePage(value: string | null): number {
  const page = Number(value ?? '1')
  return Number.isInteger(page) && page > 0 ? page : 1
}

function parseSerialStatus(value: string | null): ProductSerialStatus | undefined {
  if (value === 'IN_STOCK' || value === 'OUT') return value
  return undefined
}

export function ProductSerialsTab({ productId }: { productId: number }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawStatus = searchParams.get('serial_status')
  const status = parseSerialStatus(rawStatus)
  const selectedStatus = status ?? ''
  const serialPage = parsePositivePage(searchParams.get('serial_page'))

  const serials = useProductSerials(productId, {
    status,
    page: serialPage,
    page_size: pageSize,
  })

  function changeStatus(nextStatus: '' | ProductSerialStatus) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (nextStatus) next.set('serial_status', nextStatus)
        else next.delete('serial_status')
        next.delete('serial_page')
        return next
      },
      { replace: true },
    )
  }

  function changePage(nextPage: number) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('serial_page', String(nextPage))
        return next
      },
      { replace: true },
    )
  }

  const columns: readonly DataTableColumn<ProductSerial>[] = [
    {
      id: 'serial_number',
      header: 'Serial number',
      cell: (row) => (
        <span className="font-mono font-medium text-foreground">
          {row.serial_number}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      id: 'in_txn',
      header: 'In txn',
      cell: (row) => (
        <span className="font-mono text-xs text-secondary">#{row.in_txn}</span>
      ),
    },
    {
      id: 'out_txn',
      header: 'Out txn',
      cell: (row) => (
        <span className="font-mono text-xs text-secondary">
          {row.out_txn ? `#${row.out_txn}` : '—'}
        </span>
      ),
    },
    {
      id: 'updated_at',
      header: 'Updated',
      cell: (row) => (
        <span className="whitespace-nowrap text-xs tabular-nums text-secondary">
          {formatDateTime(row.updated_at)}
        </span>
      ),
    },
  ]

  const emptyMessage =
    status === 'IN_STOCK'
      ? 'No in-stock serial numbers found.'
      : status === 'OUT'
        ? 'No out serial numbers found.'
        : 'No serial numbers found.'

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Filter serials by status"
        className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
      >
        {statusFilters.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={selectedStatus === filter.value}
            onClick={() => changeStatus(filter.value)}
            className={`min-h-8 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              selectedStatus === filter.value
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
        rows={serials.data?.results ?? []}
        getRowId={(row) => row.id}
        page={serialPage}
        pageSize={pageSize}
        total={serials.data?.count ?? 0}
        sort={null}
        onPageChange={changePage}
        onSortChange={() => undefined}
        isLoading={serials.isLoading}
        onRetry={() => void serials.refetch()}
        error={
          serials.error ? 'Serial numbers could not be loaded.' : undefined
        }
        emptyMessage={emptyMessage}
      />
    </div>
  )
}

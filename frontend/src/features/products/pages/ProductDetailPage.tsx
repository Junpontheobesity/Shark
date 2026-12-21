import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { useStockTransactions } from '@/features/stock/hooks'
import type { StockTransaction } from '@/features/stock/types'
import { useProduct } from '../hooks'
import { EmptyState, ErrorState, LoadingState } from '@/components/QueryState'
import { ProductInfo } from '../components/ProductInfo'

function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function formatDelta(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}

export function ProductDetailPage() {
  const { id } = useParams()
  const productId = Number(id)
  const { role } = useAuth()
  const product = useProduct(productId)
  const history = useStockTransactions({ product: productId, page_size: 20 })

  if (product.isLoading) {
    return (
      <section><LoadingState label="Loading product..." /></section>
    )
  }

  if (product.error) {
    return (
      <section>
        <ErrorState
          message="Product could not be loaded."
          onRetry={() => void product.refetch()}
        />
      </section>
    )
  }

  if (!product.data) {
    return (
      <section><EmptyState message="Product not found." /></section>
    )
  }

  const historyColumns: readonly DataTableColumn<StockTransaction>[] = [
    {
      id: 'doc',
      header: 'Document',
      cell: (row) => (
        <Link
          className="font-mono text-xs font-medium text-foreground underline-offset-4 hover:underline"
          to={`/stock/documents/${row.doc}`}
        >
          #{row.doc}
        </Link>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      cell: (row) => <StatusBadge status={row.doc_type} />,
    },
    {
      id: 'quantity',
      header: 'Quantity change',
      align: 'right',
      cell: (row) => (
        <span
          className={`font-mono font-semibold tabular-nums ${
            row.quantity_change > 0
              ? 'text-in-stock'
              : row.quantity_change < 0
                ? 'text-out-of-stock'
                : 'text-foreground'
          }`}
        >
          {formatDelta(row.quantity_change)}
        </span>
      ),
    },
    {
      id: 'balance',
      header: 'Balance after',
      align: 'right',
      cell: (row) => <span className="tabular-nums">{row.balance_after}</span>,
    },
    {
      id: 'cost',
      header: 'Unit cost',
      align: 'right',
      cell: (row) => <span className="tabular-nums">${row.unit_cost}</span>,
    },
    {
      id: 'created',
      header: 'Created',
      cell: (row) => (
        <span className="whitespace-nowrap text-xs tabular-nums text-secondary">
          {formatDateTime(row.created_at)}
        </span>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Back to products
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {product.data.name}
          </h1>
          <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-xs text-muted">
            {product.data.sku}
          </span>
        </div>
        {role === 'admin' && (
          <Link
            to={`/products/${product.data.id}/edit`}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Edit product
          </Link>
        )}
      </div>
      <ProductInfo product={product.data} />
      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Stock history
        </h2>
        <DataTable
          columns={historyColumns}
          rows={history.data?.results ?? []}
          getRowId={(row) => row.id}
          page={1}
          pageSize={20}
          total={history.data?.count ?? 0}
          sort={null}
          onPageChange={() => undefined}
          onSortChange={() => undefined}
          isLoading={history.isLoading}
          onRetry={() => void history.refetch()}
          error={
            history.error
              ? 'Stock history could not be loaded.'
              : undefined
          }
          emptyMessage="No stock history found."
        />
      </div>
    </section>
  )
}

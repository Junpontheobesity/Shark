import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { useStockTransactions } from '@/features/stock/hooks'
import type { StockTransaction } from '@/features/stock/types'
import { useProduct } from '../hooks'
import { EmptyState, ErrorState, LoadingState } from '@/components/QueryState'
import { ProductInfo } from '../components/ProductInfo'

function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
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
          className="font-medium underline-offset-4 hover:underline"
          to={`/stock/documents/${row.doc}`}
        >
          #{row.doc}
        </Link>
      ),
    },
    { id: 'type', header: 'Type', cell: (row) => row.doc_type },
    {
      id: 'quantity',
      header: 'Quantity change',
      align: 'right',
      cell: (row) => String(row.quantity_change),
    },
    {
      id: 'balance',
      header: 'Balance after',
      align: 'right',
      cell: (row) => String(row.balance_after),
    },
    { id: 'cost', header: 'Unit cost', align: 'right', cell: (row) => row.unit_cost },
    {
      id: 'created',
      header: 'Created',
      cell: (row) => formatDateTime(row.created_at),
    },
  ]

  return (
    <section className="space-y-5">
      <Link
        to="/products"
        className="inline-flex text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
      >
        Back to products
      </Link>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">{product.data.name}</h1>
        {role === 'admin' && (
          <Link
            to={`/products/${product.data.id}/edit`}
            className="inline-flex h-11 items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Edit product
          </Link>
        )}
      </div>
      <ProductInfo product={product.data} />
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Stock history</h2>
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

import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useStockTransactions } from '@/features/stock/hooks'
import type { StockTransaction } from '@/features/stock/types'
import { useProduct } from '../hooks'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryState'
import { ProductInfo } from '../components/ProductInfo'
import { ProductSerialsTab } from '../components/ProductSerialsTab'
import { formatDateTime, formatDelta } from '@/lib/formatters'

function parsePositivePage(value: string | null): number {
  const page = Number(value ?? '1')
  return Number.isInteger(page) && page > 0 ? page : 1
}

export function ProductDetailPage() {
  const { id } = useParams()
  const productId = Number(id)
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const historyPage = parsePositivePage(searchParams.get('history_page'))
  const activeTab = searchParams.get('tab') === 'serials' ? 'serials' : 'history'
  const product = useProduct(productId)
  const history = useStockTransactions({
    product: productId,
    page: historyPage,
    page_size: 20,
  })

  function changeTab(tab: 'history' | 'serials') {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (tab === 'serials') next.set('tab', 'serials')
        else next.delete('tab')
        return next
      },
      { replace: true },
    )
  }

  function changeHistoryPage(nextPage: number) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('history_page', String(nextPage))
        return next
      },
      { replace: true },
    )
  }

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

  const isSerialized = product.data.tracks_serial === 1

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

  const historyTable = (
    <DataTable
      columns={historyColumns}
      rows={history.data?.results ?? []}
      getRowId={(row) => row.id}
      page={historyPage}
      pageSize={20}
      total={history.data?.count ?? 0}
      sort={null}
      onPageChange={changeHistoryPage}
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
  )

  return (
    <section className="space-y-4">
      <PageHeader
        title={product.data.name}
        description={`SKU ${product.data.sku}`}
        backTo="/products"
        backLabel="Back to products"
        actions={
          role === 'admin' ? (
            <Link
              to={`/products/${product.data.id}/edit`}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Edit product
            </Link>
          ) : undefined
        }
      />
      <ProductInfo product={product.data} />
      {isSerialized ? (
        <div className="space-y-3">
          <div role="tablist" aria-label="Product details" className="flex gap-1 border-b border-border">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              onClick={() => changeTab('history')}
              className={
                activeTab === 'history'
                  ? 'border-b-2 border-primary px-3 py-2 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                  : 'border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
              }
            >
              Stock history
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'serials'}
              onClick={() => changeTab('serials')}
              className={
                activeTab === 'serials'
                  ? 'border-b-2 border-primary px-3 py-2 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                  : 'border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
              }
            >
              Serials
            </button>
          </div>
          {activeTab === 'serials' ? (
            <ProductSerialsTab productId={product.data.id} />
          ) : (
            historyTable
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Stock history
          </h2>
          {historyTable}
        </div>
      )}
    </section>
  )
}

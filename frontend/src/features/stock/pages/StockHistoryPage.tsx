import { useState } from 'react'
import { Lock, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { ProductPicker } from '@/components/shared/ProductPicker'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/features/auth/useAuth'
import { useProduct, useProductSearch } from '@/features/products/hooks'
import type { Product } from '@/features/products/types'
import {
  useStockDocuments,
  useStockTransactions,
} from '../hooks'
import type {
  StockDocument,
  StockDocumentType,
  StockTransaction,
} from '../types'
import { formatDateTime, formatDelta } from '@/lib/formatters'

function positivePage(value: string | null): number {
  const page = Number(value ?? '1')
  return Number.isInteger(page) && page > 0 ? page : 1
}

export function StockHistoryPage() {
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<'ledger' | 'documents'>('ledger')
  const [productSearch, setProductSearch] = useState('')
  const [selectedProductOverride, setSelectedProductOverride] =
    useState<Product | null>(null)
  const pageSize = 20
  const page = positivePage(searchParams.get('page'))
  const productValue = searchParams.get('product')
  const productId = productValue && /^\d+$/.test(productValue)
    ? Number(productValue)
    : undefined
  const typeValue = searchParams.get('type')
  const type = typeValue && ['RECEIPT', 'ISSUE', 'ADJUSTMENT'].includes(typeValue)
    ? typeValue as StockDocumentType
    : undefined
  const dateFrom = searchParams.get('date_from') ?? undefined
  const dateTo = searchParams.get('date_to') ?? undefined

  const ledger = useStockTransactions(
    {
      page,
      page_size: pageSize,
      product: productId,
      type,
      date_from: dateFrom,
      date_to: dateTo,
    },
    { enabled: tab === 'ledger' },
  )
  const documents = useStockDocuments(
    {
      page,
      page_size: pageSize,
      product: productId,
      type,
      date_from: dateFrom,
      date_to: dateTo,
    },
    { enabled: tab === 'documents' },
  )
  const productResults = useProductSearch(productSearch)
  const productDetail = useProduct(productId ?? 0)
  const productOptions = productResults.data?.results ?? []
  const selectedProduct: Product | null = productId
    ? (selectedProductOverride?.id === productId
        ? selectedProductOverride
        : (productDetail.data ??
          productOptions.find((product) => product.id === productId) ??
          null))
    : null

  function setFilter(key: 'product' | 'type' | 'date_from' | 'date_to', value: string) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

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

  const ledgerColumns: readonly DataTableColumn<StockTransaction>[] = [
    {
      id: 'created',
      header: 'Date',
      cell: (row) => (
        <span className="whitespace-nowrap text-xs tabular-nums text-secondary">
          {formatDateTime(row.created_at)}
        </span>
      ),
    },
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
      id: 'product',
      header: 'Product',
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-foreground">{row.product_name}</p>
          <p className="font-mono text-xs text-muted">{row.product_sku}</p>
        </div>
      ),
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
      cell: (row) => (
        <span className="tabular-nums text-secondary">{row.unit_cost}</span>
      ),
    },
  ]

  const documentColumns: readonly DataTableColumn<StockDocument>[] = [
    {
      id: 'doc_number',
      header: 'Document',
      cell: (row) => (
        <Link
          className="font-mono text-xs font-semibold text-foreground underline-offset-4 hover:underline"
          to={`/stock/documents/${row.id}`}
        >
          {row.doc_number}
        </Link>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      cell: (row) => <StatusBadge status={row.doc_type} />,
    },
    {
      id: 'created',
      header: 'Date',
      cell: (row) => (
        <span className="whitespace-nowrap text-xs tabular-nums text-secondary">
          {formatDateTime(row.created_at)}
        </span>
      ),
    },
    {
      id: 'po',
      header: 'PO',
      cell: (row) => (
        <span className="font-mono text-xs text-secondary">
          {row.po ? `#${row.po}` : '-'}
        </span>
      ),
    },
    {
      id: 'reason',
      header: 'Reason / note',
      cell: (row) => (
        <span className="text-secondary">{row.reason_code || row.note || '-'}</span>
      ),
    },
    {
      id: 'created_by',
      header: 'Created by',
      cell: (row) => (
        <span className="text-secondary">{row.created_by_name}</span>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <PageHeader
        title="Stock history"
        description="Read-only audit trail of every stock receipt, issue, and adjustment"
        actions={
          <>
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2 py-1 text-[0.6875rem] font-medium text-muted">
              <Lock aria-hidden="true" className="size-3" />
              Immutable ledger
            </span>
            <Link
              to="/stock/issue"
              className="inline-flex h-9 items-center justify-center rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Issue stock
            </Link>
            {role === 'admin' && (
              <Link
                to="/stock/adjust"
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Adjust stock
              </Link>
            )}
          </>
        }
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-56">
          <Label htmlFor="history-product" className="text-xs font-medium text-secondary">
            Product
          </Label>
          <div className="mt-1 flex items-center gap-1.5">
            <div className="min-w-0 flex-1">
              <ProductPicker
                id="history-product"
                ariaLabel="Product"
                placeholder="All products"
                products={productOptions}
                value={selectedProduct}
                search={productSearch}
                onSearchChange={setProductSearch}
                onValueChange={(product) => {
                  setSelectedProductOverride(product)
                  setFilter('product', String(product.id))
                }}
                isLoading={productResults.isLoading}
                error={productResults.error}
              />
            </div>
            {productId !== undefined && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Clear product filter"
                onClick={() => {
                  setSelectedProductOverride(null)
                  setProductSearch('')
                  setFilter('product', '')
                }}
                className="size-10 shrink-0"
              >
                <X aria-hidden="true" className="size-4" />
              </Button>
            )}
          </div>
        </div>
        <div className="min-w-40">
          <Label htmlFor="history-type" className="text-xs font-medium text-secondary">
            Type
          </Label>
          <Select
            value={type ?? ''}
            onValueChange={(value) => setFilter('type', value)}
          >
            <SelectTrigger
              id="history-type"
              aria-label="Type"
              className="mt-1"
            >
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="RECEIPT">Receipt</SelectItem>
              <SelectItem value="ISSUE">Issue</SelectItem>
              <SelectItem value="ADJUSTMENT">Adjustment</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-40">
          <Label htmlFor="history-date-from" className="text-xs font-medium text-secondary">
            From
          </Label>
          <Input
            id="history-date-from"
            type="date"
            className="mt-1 tabular-nums"
            value={dateFrom ?? ''}
            onChange={(event) => setFilter('date_from', event.currentTarget.value)}
          />
        </div>
        <div className="min-w-40">
          <Label htmlFor="history-date-to" className="text-xs font-medium text-secondary">
            To
          </Label>
          <Input
            id="history-date-to"
            type="date"
            className="mt-1 tabular-nums"
            value={dateTo ?? ''}
            onChange={(event) => setFilter('date_to', event.currentTarget.value)}
          />
        </div>
      </div>

      <div className="flex gap-1 border-b border-border">
        <button
          type="button"
          className={
            tab === 'ledger'
              ? 'border-b-2 border-primary px-3 py-2 text-sm font-semibold text-foreground'
              : 'border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted hover:text-foreground'
          }
          onClick={() => setTab('ledger')}
        >
          Ledger
        </button>
        <button
          type="button"
          className={
            tab === 'documents'
              ? 'border-b-2 border-primary px-3 py-2 text-sm font-semibold text-foreground'
              : 'border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted hover:text-foreground'
          }
          onClick={() => setTab('documents')}
        >
          Documents
        </button>
      </div>

      {tab === 'ledger' ? (
        <DataTable
          columns={ledgerColumns}
          rows={ledger.data?.results ?? []}
          getRowId={(row) => row.id}
          page={page}
          pageSize={pageSize}
          total={ledger.data?.count ?? 0}
          sort={null}
          onPageChange={changePage}
          onSortChange={() => undefined}
          isLoading={ledger.isLoading}
          onRetry={() => void ledger.refetch()}
          error={ledger.error ? 'Stock ledger could not be loaded.' : undefined}
          emptyMessage="No ledger transactions found."
        />
      ) : (
        <DataTable
          columns={documentColumns}
          rows={documents.data?.results ?? []}
          getRowId={(row) => row.id}
          page={page}
          pageSize={pageSize}
          total={documents.data?.count ?? 0}
          sort={null}
          onPageChange={changePage}
          onSortChange={() => undefined}
          isLoading={documents.isLoading}
          onRetry={() => void documents.refetch()}
          error={documents.error ? 'Stock documents could not be loaded.' : undefined}
          emptyMessage="No stock documents found."
        />
      )}
    </section>
  )
}

import { useState } from 'react'
import { Lock } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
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
import { useProducts } from '@/features/products/hooks'
import {
  useStockDocuments,
  useStockTransactions,
} from '../hooks'
import type {
  StockDocument,
  StockDocumentType,
  StockTransaction,
} from '../types'

function positivePage(value: string | null): number {
  const page = Number(value ?? '1')
  return Number.isInteger(page) && page > 0 ? page : 1
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function formatQuantityChange(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}

export function StockHistoryPage() {
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<'ledger' | 'documents'>('ledger')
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

  const ledger = useStockTransactions({
    page,
    page_size: pageSize,
    product: productId,
    type,
    date_from: dateFrom,
    date_to: dateTo,
  })
  const documents = useStockDocuments({
    page,
    page_size: pageSize,
    product: productId,
    type,
    date_from: dateFrom,
    date_to: dateTo,
  })
  const products = useProducts({ page_size: 100 })
  const productOptions = products.data?.results ?? []
  const productName = (id: number) =>
    productOptions.find((product) => product.id === id)?.name ?? `Product #${id}`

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
        <span className="font-medium text-foreground">{productName(row.product)}</span>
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
          {formatQuantityChange(row.quantity_change)}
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
        <span className="tabular-nums text-secondary">User #{row.created_by}</span>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Stock history
            </h1>
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[0.6875rem] font-medium text-muted">
              <Lock aria-hidden="true" className="size-3" />
              Immutable ledger
            </span>
          </div>
          <p className="mt-0.5 text-sm text-secondary">
            Read-only audit trail of every stock receipt, issue, and adjustment
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-44">
          <Label htmlFor="history-product" className="text-xs font-medium text-secondary">
            Product
          </Label>
          <Select
            value={productId ? String(productId) : ''}
            onValueChange={(value) => setFilter('product', value)}
          >
            <SelectTrigger
              id="history-product"
              aria-label="Product"
              className="mt-1"
            >
              <SelectValue placeholder="All products" />
            </SelectTrigger>
            <SelectContent>
              {productOptions.map((product) => (
                <SelectItem key={product.id} value={String(product.id)}>
                  {product.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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

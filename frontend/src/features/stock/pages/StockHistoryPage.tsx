import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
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

export function StockHistoryPage() {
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
      id: 'doc',
      header: 'Document',
      cell: (row) => (
        <Link className="font-medium underline-offset-4 hover:underline" to={`/stock/documents/${row.doc}`}>
          #{row.doc}
        </Link>
      ),
    },
    { id: 'type', header: 'Type', cell: (row) => row.doc_type },
    { id: 'product', header: 'Product', cell: (row) => productName(row.product) },
    { id: 'quantity', header: 'Quantity', cell: (row) => String(row.quantity_change) },
    { id: 'balance', header: 'Balance after', cell: (row) => String(row.balance_after) },
    { id: 'cost', header: 'Unit cost', cell: (row) => row.unit_cost },
    { id: 'created', header: 'Created', cell: (row) => formatDateTime(row.created_at) },
  ]

  const documentColumns: readonly DataTableColumn<StockDocument>[] = [
    {
      id: 'doc_number',
      header: 'Document',
      cell: (row) => (
        <Link className="font-medium underline-offset-4 hover:underline" to={`/stock/documents/${row.id}`}>
          {row.doc_number}
        </Link>
      ),
    },
    { id: 'type', header: 'Type', cell: (row) => row.doc_type },
    { id: 'po', header: 'PO', cell: (row) => row.po ? `#${row.po}` : '-' },
    { id: 'reason', header: 'Reason / note', cell: (row) => row.reason_code || row.note || '-' },
    { id: 'created_by', header: 'Created by', cell: (row) => `User #${row.created_by}` },
    { id: 'created', header: 'Created', cell: (row) => formatDateTime(row.created_at) },
  ]

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Stock history</h1>

      <div className="flex flex-wrap gap-2">
        <div className="min-w-44 space-y-1">
          <label className="text-sm font-medium" htmlFor="history-product">Product</label>
          <select
            id="history-product"
            aria-label="Product"
            className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
            value={productId ? String(productId) : ''}
            onChange={(event) => setFilter('product', event.currentTarget.value)}
          >
            <option value="">All products</option>
            {productOptions.map((product) => (
              <option key={product.id} value={product.id}>{product.name}</option>
            ))}
          </select>
        </div>
        <div className="min-w-44 space-y-1">
          <label className="text-sm font-medium" htmlFor="history-type">Type</label>
          <select
            id="history-type"
            aria-label="Type"
            className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
            value={type ?? ''}
            onChange={(event) => setFilter('type', event.currentTarget.value)}
          >
            <option value="">All types</option>
            <option value="RECEIPT">Receipt</option>
            <option value="ISSUE">Issue</option>
            <option value="ADJUSTMENT">Adjustment</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="history-date-from">From</label>
          <input
            id="history-date-from"
            type="date"
            className="h-11 rounded-md border border-slate-300 bg-white px-3 text-sm"
            value={dateFrom ?? ''}
            onChange={(event) => setFilter('date_from', event.currentTarget.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="history-date-to">To</label>
          <input
            id="history-date-to"
            type="date"
            className="h-11 rounded-md border border-slate-300 bg-white px-3 text-sm"
            value={dateTo ?? ''}
            onChange={(event) => setFilter('date_to', event.currentTarget.value)}
          />
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          className={tab === 'ledger' ? 'border-b-2 border-slate-950 px-3 py-2 text-sm font-semibold' : 'px-3 py-2 text-sm text-slate-600'}
          onClick={() => setTab('ledger')}
        >
          Ledger
        </button>
        <button
          type="button"
          className={tab === 'documents' ? 'border-b-2 border-slate-950 px-3 py-2 text-sm font-semibold' : 'px-3 py-2 text-sm text-slate-600'}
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

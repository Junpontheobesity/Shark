import { ArrowLeft, Lock } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { useStockDocument } from '../hooks'
import type { StockTransaction } from '../types'
import { EmptyState, ErrorState, LoadingState } from '@/components/QueryState'

function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function formatDelta(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}

export function StockDocumentDetailPage() {
  const { id } = useParams()
  const documentId = Number(id)
  const validId = Number.isInteger(documentId) && documentId > 0
  const document = useStockDocument(validId ? documentId : 0)

  if (!validId) {
    return (
      <section><ErrorState message="Document not found." /></section>
    )
  }

  if (document.isLoading) {
    return (
      <section><LoadingState label="Loading document..." /></section>
    )
  }

  if (document.error) {
    return (
      <section>
        <ErrorState
          message="Document could not be loaded."
          onRetry={() => void document.refetch()}
        />
      </section>
    )
  }

  if (!document.data) {
    return (
      <section><EmptyState message="Document not found." /></section>
    )
  }

  const columns: readonly DataTableColumn<StockTransaction>[] = [
    {
      id: 'product',
      header: 'Product',
      cell: (row) => (
        <span className="font-medium tabular-nums text-foreground">
          Product #{row.product}
        </span>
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
      cell: (row) => <span className="tabular-nums text-secondary">{row.unit_cost}</span>,
    },
    {
      id: 'po_item',
      header: 'PO item',
      cell: (row) => (
        <span className="font-mono text-xs text-secondary">
          {row.po_item ? `#${row.po_item}` : '-'}
        </span>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <Link
        to="/stock/history"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Back to stock history
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {document.data.doc_number}
          </h1>
          <StatusBadge status={document.data.doc_type} />
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">
          <Lock aria-hidden="true" className="size-3.5" />
          Immutable record
        </span>
      </div>

      <dl className="grid gap-x-6 gap-y-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: 'Type', value: document.data.doc_type },
          { label: 'PO', value: document.data.po ? `#${document.data.po}` : '-', mono: true },
          { label: 'Reason', value: document.data.reason_code || '-' },
          { label: 'Note', value: document.data.note || '-' },
          { label: 'Created by', value: `User #${document.data.created_by}`, tabular: true },
          { label: 'Created', value: formatDateTime(document.data.created_at), tabular: true },
        ].map(({ label, value, mono, tabular }) => (
          <div key={label}>
            <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
              {label}
            </dt>
            <dd
              className={`mt-1 break-words text-sm text-foreground ${
                mono ? 'font-mono' : tabular ? 'tabular-nums' : ''
              }`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Ledger lines
        </h2>
        <DataTable
          columns={columns}
          rows={document.data.transactions}
          getRowId={(row) => row.id}
          page={1}
          pageSize={document.data.transactions.length || 1}
          total={document.data.transactions.length}
          sort={null}
          onPageChange={() => undefined}
          onSortChange={() => undefined}
          emptyMessage="No ledger lines found."
        />
      </div>
    </section>
  )
}

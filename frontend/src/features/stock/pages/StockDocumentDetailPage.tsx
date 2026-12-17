import { Link, useParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { useStockDocument } from '../hooks'
import type { StockTransaction } from '../types'

function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

export function StockDocumentDetailPage() {
  const { id } = useParams()
  const documentId = Number(id)
  const validId = Number.isInteger(documentId) && documentId > 0
  const document = useStockDocument(validId ? documentId : 0)

  if (!validId) {
    return (
      <section role="alert" className="text-sm text-red-700">
        Document not found.
      </section>
    )
  }

  if (document.isLoading) {
    return (
      <section role="status" className="text-sm text-slate-600">
        Loading document...
      </section>
    )
  }

  if (document.error) {
    return (
      <section role="alert" className="text-sm text-red-700">
        Document could not be loaded.
      </section>
    )
  }

  if (!document.data) {
    return (
      <section role="alert" className="text-sm text-red-700">
        Document not found.
      </section>
    )
  }

  const columns: readonly DataTableColumn<StockTransaction>[] = [
    { id: 'product', header: 'Product', cell: (row) => `Product #${row.product}` },
    { id: 'quantity', header: 'Quantity change', cell: (row) => String(row.quantity_change) },
    { id: 'balance', header: 'Balance after', cell: (row) => String(row.balance_after) },
    { id: 'cost', header: 'Unit cost', cell: (row) => row.unit_cost },
    { id: 'po_item', header: 'PO item', cell: (row) => row.po_item ? `#${row.po_item}` : '-' },
  ]

  return (
    <section className="space-y-5">
      <Link
        to="/stock/history"
        className="inline-flex text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline"
      >
        Back to stock history
      </Link>
      <h1 className="text-2xl font-semibold">{document.data.doc_number}</h1>

      <dl className="grid gap-x-6 gap-y-4 rounded-md border border-slate-200 bg-white p-4 sm:grid-cols-2">
        {[
          ['Type', document.data.doc_type],
          ['PO', document.data.po ? `#${document.data.po}` : '-'],
          ['Reason', document.data.reason_code || '-'],
          ['Note', document.data.note || '-'],
          ['Created by', `User #${document.data.created_by}`],
          ['Created', formatDateTime(document.data.created_at)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
            <dd className="mt-1 break-words text-sm text-slate-950">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Ledger lines</h2>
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

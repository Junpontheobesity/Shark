import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryState'
import { useStockDocuments } from '@/features/stock/hooks'
import type { StockDocument } from '@/features/stock/types'
import { formatDateTime } from '@/lib/formatters'

const receiptPageSize = 20

const receiptColumns: readonly DataTableColumn<StockDocument>[] = [
  {
    id: 'doc_number',
    header: 'Document',
    cell: (receipt) => (
      <Link
        to={`/stock/documents/${receipt.id}`}
        className="font-mono text-xs font-medium text-foreground underline-offset-4 hover:underline"
      >
        {receipt.doc_number}
      </Link>
    ),
  },
  {
    id: 'created_at',
    header: 'Created',
    cell: (receipt) => (
      <span className="text-xs tabular-nums text-secondary">
        {formatDateTime(receipt.created_at)}
      </span>
    ),
  },
  {
    id: 'created_by',
    header: 'Created by',
    cell: (receipt) => (
      <span className="tabular-nums text-secondary">
        User {receipt.created_by}
      </span>
    ),
  },
]

interface PurchaseOrderReceiptsSectionProps {
  poId: number
}

export function PurchaseOrderReceiptsSection({
  poId,
}: PurchaseOrderReceiptsSectionProps) {
  const [receiptPagination, setReceiptPagination] = useState({ poId, page: 1 })
  const receiptPage = receiptPagination.poId === poId ? receiptPagination.page : 1
  const receipts = useStockDocuments({
    page: receiptPage,
    po: poId,
    doc_type: 'RECEIPT',
    page_size: receiptPageSize,
  })

  return (
    <div className="rounded-lg border border-border bg-surface">
      <h2 className="border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
        Receipts
      </h2>
      <div className="p-3">
        {receipts.isLoading ? (
          <LoadingState label="Loading receipts..." />
        ) : receipts.error ? (
          <ErrorState
            message="Receipts could not be loaded."
            onRetry={() => void receipts.refetch()}
          />
        ) : !receipts.data || receipts.data.results.length === 0 ? (
          <EmptyState message="No receipts recorded." />
        ) : (
          <DataTable
            columns={receiptColumns}
            rows={receipts.data.results}
            getRowId={(receipt) => receipt.id}
            page={receiptPage}
            pageSize={receiptPageSize}
            total={receipts.data.count}
            sort={null}
            onPageChange={(nextPage) => setReceiptPagination({ poId, page: nextPage })}
            onSortChange={() => undefined}
            emptyMessage="No receipts recorded."
          />
        )}
      </div>
    </div>
  )
}

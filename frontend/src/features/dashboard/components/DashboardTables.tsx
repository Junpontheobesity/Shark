import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PackageX, TriangleAlert } from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  formatDashboardDate,
  formatDashboardDateTime,
  formatMoney,
  formatReasonCode,
  getDaysOverdue,
} from '@/lib/formatters'
import type { AuthRole } from '@/features/auth/types'
import type {
  DashboardLowStockProduct,
  DashboardOpenPurchaseOrder,
  DashboardRecentActivity,
} from '../types'

interface DashboardTableProps {
  label: string
  children: ReactNode
}

function TableFrame({ label, children }: DashboardTableProps) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-md border border-border">
      <Table aria-label={label} className="min-w-[36rem]">
        {children}
      </Table>
    </div>
  )
}

export function NeedsReorderTable({
  rows,
}: {
  rows: readonly DashboardLowStockProduct[]
  role: AuthRole | null
}) {
  const sortedRows = [...rows].sort((left, right) => {
    const leftOutOfStock = left.quantity_on_hand === 0
    const rightOutOfStock = right.quantity_on_hand === 0
    if (leftOutOfStock !== rightOutOfStock) {
      return leftOutOfStock ? -1 : 1
    }
    return (
      right.shortfall - left.shortfall ||
      left.sku.localeCompare(right.sku)
    )
  })
  const [showAll, setShowAll] = useState(false)
  const visibleRows = showAll ? sortedRows : sortedRows.slice(0, 8)

  return (
    <div>
      <TableFrame label="Needs reorder">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Product</TableHead>
            <TableHead className="text-right">On hand</TableHead>
            <TableHead className="text-right">Reorder</TableHead>
            <TableHead className="text-right">Shortfall</TableHead>
            <TableHead className="text-right">On order</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibleRows.map((product) => (
            <TableRow key={product.product_id}>
              <TableCell>
                <Link
                  to={`/products/${product.product_id}`}
                  className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {product.name}
                </Link>
                <span className="mt-0.5 block font-mono text-xs tabular-nums text-muted">
                  {product.sku}
                </span>
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                {product.quantity_on_hand}
              </TableCell>
              <TableCell className="text-right tabular-nums text-secondary">
                {product.reorder_level}
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums text-out-of-stock">
                {product.shortfall}
              </TableCell>
              <TableCell
                className={`text-right tabular-nums ${
                  product.on_order === 0
                    ? 'font-semibold text-out-of-stock'
                    : 'text-foreground'
                }`}
              >
                {product.on_order === 0 ? (
                  <span className="inline-flex flex-col items-end gap-0.5">
                    <span>0</span>
                    <span className="text-[0.6875rem] font-medium text-out-of-stock">
                      not ordered
                    </span>
                  </span>
                ) : (
                  product.on_order
                )}
              </TableCell>
              <TableCell>
                {product.quantity_on_hand === 0 ? (
                  <Badge variant="out-of-stock" className="whitespace-nowrap">
                    <PackageX className="mr-1 size-3 shrink-0" aria-hidden="true" />
                    Out
                  </Badge>
                ) : (
                  <Badge variant="low-stock" className="whitespace-nowrap">
                    <TriangleAlert
                      className="mr-1 size-3 shrink-0"
                      aria-hidden="true"
                    />
                    Low
                  </Badge>
                )}
              </TableCell>
              <TableCell>
                <Link
                  to={`/products/${product.product_id}`}
                  className="text-xs font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  View
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </TableFrame>
      {!showAll && rows.length > 8 && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-2.5 text-xs font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Show all {rows.length}
        </button>
      )}
    </div>
  )
}

export function OpenPurchaseOrdersTable({
  rows,
}: {
  rows: readonly DashboardOpenPurchaseOrder[]
}) {
  return (
    <TableFrame label="Open purchase orders">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>PO number</TableHead>
          <TableHead>Supplier</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Expected</TableHead>
          <TableHead className="text-right">Outstanding units</TableHead>
          <TableHead className="text-right">Outstanding value</TableHead>
          <TableHead>Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((purchaseOrder) => {
          const daysOverdue = getDaysOverdue(purchaseOrder.expected_date)
          const receivable =
            purchaseOrder.status === 'ORDERED' ||
            purchaseOrder.status === 'PARTIALLY_RECEIVED'

          return (
            <TableRow key={purchaseOrder.id}>
              <TableCell>
                <Link
                  to={`/purchase-orders/${purchaseOrder.id}`}
                  className="font-mono text-xs font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {purchaseOrder.po_number}
                </Link>
              </TableCell>
              <TableCell className="text-secondary">
                {purchaseOrder.supplier_name}
              </TableCell>
              <TableCell>
                <StatusBadge status={purchaseOrder.status} showDot />
              </TableCell>
              <TableCell>
                <span className="flex items-center gap-2 whitespace-nowrap tabular-nums">
                  {formatDashboardDate(purchaseOrder.expected_date)}
                  {purchaseOrder.is_overdue && daysOverdue !== null && (
                    <span className="rounded border border-out-of-stock-border bg-out-of-stock-bg px-1.5 py-0.5 text-[0.6875rem] font-medium text-out-of-stock">
                      {daysOverdue} {daysOverdue === 1 ? 'day' : 'days'} overdue
                    </span>
                  )}
                </span>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {purchaseOrder.outstanding_quantity}
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                {formatMoney(purchaseOrder.outstanding_value)}
              </TableCell>
              <TableCell>
                <Link
                  to={
                    receivable
                      ? `/purchase-orders/${purchaseOrder.id}/receive`
                      : `/purchase-orders/${purchaseOrder.id}`
                  }
                  className="inline-flex h-7 items-center rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {receivable ? 'Receive' : 'View'}
                </Link>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </TableFrame>
  )
}

export function RecentActivityTimeline({
  rows,
}: {
  rows: readonly DashboardRecentActivity[]
}) {
  return (
    <ol
      aria-label="Recent inventory activity"
      className="divide-y divide-border"
    >
      {rows.slice(0, 6).map((activity) => {
        const isReceipt = activity.doc_type === 'RECEIPT'
        const isIssue = activity.doc_type === 'ISSUE'
        const isAdjustment = activity.doc_type === 'ADJUSTMENT'
        const directionClass = isReceipt
          ? 'text-in-stock'
          : isIssue
            ? 'text-foreground'
            : isAdjustment
              ? 'text-accent'
              : 'text-secondary'
        const dotClass = isReceipt
          ? 'bg-in-stock'
          : isAdjustment
            ? 'bg-accent'
            : 'bg-secondary'
        const units = isReceipt
          ? `+${activity.units}`
          : isIssue
            ? `-${activity.units}`
            : String(activity.units)

        return (
          <li key={activity.id} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
            <span
              aria-hidden="true"
              className={`mt-1.5 size-2 shrink-0 rounded-full ${dotClass}`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Link
                    to={`/stock/documents/${activity.id}`}
                    className="truncate text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {activity.product_name ?? activity.doc_number}
                  </Link>
                  <StatusBadge status={activity.doc_type} />
                </div>
                <span className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${directionClass}`}>
                  {units}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted">
                <Link
                  to={`/stock/documents/${activity.id}`}
                  className="font-mono underline-offset-4 hover:text-foreground hover:underline"
                >
                  {activity.doc_number}
                </Link>
                {activity.reason_code && (
                  <span>{formatReasonCode(activity.reason_code)}</span>
                )}
                <span>{activity.created_by}</span>
                <time dateTime={activity.created_at} className="tabular-nums">
                  {formatDashboardDateTime(activity.created_at)}
                </time>
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

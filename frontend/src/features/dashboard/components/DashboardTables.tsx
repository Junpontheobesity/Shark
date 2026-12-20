import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PackageX, TriangleAlert } from 'lucide-react'
import { StatusBadge } from '@/components/StatusBadge'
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
} from '../formatters'
import type { AuthRole } from '@/types/auth'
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
    <div className="overflow-x-auto rounded-md border border-slate-200">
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
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead className="text-right">On hand</TableHead>
            <TableHead className="text-right">Reorder level</TableHead>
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
                className="font-medium text-slate-900 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {product.name}
              </Link>
              <span className="block font-mono text-xs text-slate-500">
                {product.sku}
              </span>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {product.quantity_on_hand}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {product.reorder_level}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {product.shortfall}
            </TableCell>
            <TableCell
              className={`text-right tabular-nums ${
                product.on_order === 0
                  ? 'font-semibold text-destructive'
                  : ''
              }`}
            >
              {product.on_order === 0 ? (
                <span className="inline-flex flex-col items-end gap-1">
                  <span>0</span>
                  <span className="text-xs font-medium text-destructive">
                    not ordered
                  </span>
                </span>
              ) : (
                product.on_order
              )}
            </TableCell>
            <TableCell>
              {product.quantity_on_hand === 0 ? (
                <Badge variant="destructive">
                  <PackageX className="mr-1 size-3" aria-hidden="true" />
                  out of stock
                </Badge>
              ) : (
                <Badge variant="warning">
                  <TriangleAlert
                    className="mr-1 size-3"
                    aria-hidden="true"
                  />
                  low
                </Badge>
              )}
            </TableCell>
            <TableCell>
              <Link
                to={`/products/${product.product_id}`}
                className="font-medium text-slate-900 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
          className="mt-3 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
        <TableRow>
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
                className="font-mono font-medium text-slate-900 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {purchaseOrder.po_number}
              </Link>
            </TableCell>
            <TableCell>{purchaseOrder.supplier_name}</TableCell>
            <TableCell>
              <StatusBadge status={purchaseOrder.status} showDot />
            </TableCell>
            <TableCell>
              <span className="flex items-center gap-2 whitespace-nowrap">
                {formatDashboardDate(purchaseOrder.expected_date)}
                {purchaseOrder.is_overdue && daysOverdue !== null && (
                  <span className="text-destructive">
                    {daysOverdue} {daysOverdue === 1 ? 'day' : 'days'} overdue
                  </span>
                )}
              </span>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {purchaseOrder.outstanding_quantity}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMoney(purchaseOrder.outstanding_value)}
            </TableCell>
            <TableCell>
              <Link
                to={
                  receivable
                    ? `/purchase-orders/${purchaseOrder.id}/receive`
                    : `/purchase-orders/${purchaseOrder.id}`
                }
                className="inline-flex h-8 items-center rounded-md border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
      className="divide-y divide-slate-200"
    >
      {rows.slice(0, 6).map((activity) => {
        const isReceipt = activity.doc_type === 'RECEIPT'
        const isIssue = activity.doc_type === 'ISSUE'
        const directionClass = isReceipt
          ? 'text-success'
          : isIssue
            ? 'text-warning'
            : 'text-slate-500'
        const dotClass = isReceipt
          ? 'bg-success'
          : isIssue
            ? 'bg-warning'
            : 'bg-slate-400'
        const units = isReceipt
          ? `+${activity.units}`
          : isIssue
            ? `-${activity.units}`
            : String(activity.units)

        return (
          <li key={activity.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            <span
              aria-hidden="true"
              className={`mt-1.5 size-2 shrink-0 rounded-full ${dotClass}`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <Link
                  to={`/stock/documents/${activity.id}`}
                  className="truncate font-medium text-slate-900 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {activity.product_name ?? activity.doc_number}
                </Link>
                <span className={`shrink-0 font-mono text-sm font-semibold ${directionClass}`}>
                  {units}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <Link
                  to={`/stock/documents/${activity.id}`}
                  className="font-mono underline-offset-4 hover:underline"
                >
                  {activity.doc_number}
                </Link>
                <span>{formatReasonCode(activity.reason_code)}</span>
                <span>{activity.created_by}</span>
                <time dateTime={activity.created_at}>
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

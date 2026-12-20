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

function humanizeCode(value: string | null): string {
  return value
    ? value
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : '—'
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
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((purchaseOrder) => (
          <TableRow key={purchaseOrder.id}>
            <TableCell>
              <Link
                to={`/purchase-orders/${purchaseOrder.id}`}
                className="font-medium text-slate-900 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {purchaseOrder.po_number}
              </Link>
            </TableCell>
            <TableCell>{purchaseOrder.supplier_name}</TableCell>
            <TableCell>
              <StatusBadge status={purchaseOrder.status} />
            </TableCell>
            <TableCell>
              <span className="flex items-center gap-2 whitespace-nowrap">
                {formatDashboardDate(purchaseOrder.expected_date)}
                {purchaseOrder.is_overdue && (
                  <Badge variant="destructive">Overdue</Badge>
                )}
              </span>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {purchaseOrder.outstanding_quantity}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMoney(purchaseOrder.outstanding_value)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </TableFrame>
  )
}

export function RecentActivityTable({
  rows,
}: {
  rows: readonly DashboardRecentActivity[]
}) {
  return (
    <TableFrame label="Recent inventory activity">
      <TableHeader>
        <TableRow>
          <TableHead>Document</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Reason</TableHead>
          <TableHead className="text-right">Units</TableHead>
          <TableHead>User</TableHead>
          <TableHead>Date</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((activity) => (
          <TableRow key={activity.id}>
            <TableCell>
              <Link
                to={`/stock/documents/${activity.id}`}
                className="font-medium text-slate-900 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {activity.doc_number}
              </Link>
            </TableCell>
            <TableCell>{humanizeCode(activity.doc_type)}</TableCell>
            <TableCell>{humanizeCode(activity.reason_code)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {activity.units}
            </TableCell>
            <TableCell>{activity.created_by}</TableCell>
            <TableCell className="whitespace-nowrap">
              {formatDashboardDateTime(activity.created_at)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </TableFrame>
  )
}

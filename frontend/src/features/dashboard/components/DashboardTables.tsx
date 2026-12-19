import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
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

export function LowStockTable({
  rows,
}: {
  rows: readonly DashboardLowStockProduct[]
}) {
  return (
    <TableFrame label="Low-stock products">
      <TableHeader>
        <TableRow>
          <TableHead>SKU</TableHead>
          <TableHead>Product</TableHead>
          <TableHead className="text-right">On hand</TableHead>
          <TableHead className="text-right">Reorder level</TableHead>
          <TableHead className="text-right">Shortfall</TableHead>
          <TableHead className="text-right">On order</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((product) => (
          <TableRow key={product.product_id}>
            <TableCell className="font-mono text-xs">{product.sku}</TableCell>
            <TableCell>
              <Link
                to={`/products/${product.product_id}`}
                className="font-medium text-slate-900 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {product.name}
              </Link>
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
            <TableCell className="text-right tabular-nums">
              {product.on_order}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </TableFrame>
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

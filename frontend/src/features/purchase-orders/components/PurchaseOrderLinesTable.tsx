import { formatCurrency } from '@/lib/formatters'
import type { PurchaseOrderLine, PurchaseOrderStatus } from '../types'

interface PurchaseOrderLinesTableProps {
  lines: PurchaseOrderLine[]
  status: PurchaseOrderStatus
}

export function PurchaseOrderLinesTable({
  lines,
  status,
}: PurchaseOrderLinesTableProps) {
  const remainingLabel =
    status === 'DRAFT'
      ? 'Not received'
      : status === 'CANCELLED'
        ? 'Cancelled remainder'
        : 'Outstanding'

  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full min-w-[38rem] text-left text-sm">
          <thead className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-[0.04em] text-muted">
            <tr>
              <th className="px-4 py-2.5">Product</th>
              <th className="px-4 py-2.5 text-right">Ordered</th>
              <th className="px-4 py-2.5 text-right">Received</th>
              <th className="px-4 py-2.5 text-right">{remainingLabel}</th>
              <th className="px-4 py-2.5 text-right">Unit cost</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => {
              const remaining = line.quantity_ordered - line.quantity_received
              const pct =
                line.quantity_ordered > 0
                  ? Math.min(100, (line.quantity_received / line.quantity_ordered) * 100)
                  : 0
              return (
                <tr key={line.id} className="border-b border-border last:border-0 hover:bg-surface-hover/50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">
                      Product {line.product}
                    </div>
                    <div className="mt-1.5 h-1.5 w-36 overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className={`h-full rounded-full ${
                          remaining === 0
                            ? 'bg-in-stock'
                            : line.quantity_received > 0
                              ? 'bg-po-partial'
                              : 'bg-border-strong'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-foreground">
                    {line.quantity_ordered}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-in-stock">
                    {line.quantity_received}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                    {remaining}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-secondary">
                    {formatCurrency(line.unit_cost)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {status === 'CANCELLED' && (
        <p className="-mt-2 text-xs text-muted">
          Any unreceived quantities were cancelled and are not expected.
        </p>
      )}
    </>
  )
}

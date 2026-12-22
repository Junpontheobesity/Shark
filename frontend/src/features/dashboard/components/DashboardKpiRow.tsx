import {
  CircleDollarSign,
  ClipboardList,
  PackageX,
  TriangleAlert,
} from 'lucide-react'
import { StatCard } from '@/components/shared/StatCard'
import { Badge } from '@/components/ui/badge'
import { formatMoney, formatWholeDollar } from '@/lib/formatters'
import type { DashboardSummary } from '../types'

interface DashboardKpiRowProps {
  data?: DashboardSummary
  isLoading: boolean
  isError: boolean
}

export function DashboardKpiRow({
  data,
  isLoading,
  isError,
}: DashboardKpiRowProps) {
  const overdueCount = data?.alert_counts.overdue_purchase_orders ?? 0

  return (
    <div
      role="group"
      aria-label="Inventory key performance indicators"
      className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <StatCard
        title="Out of stock"
        value={data ? String(data.out_of_stock_count) : undefined}
        subValue={
          data
            ? data.out_of_stock_count > 0
              ? 'needs reorder'
              : 'All stocked'
            : undefined
        }
        icon={<PackageX className="size-4" />}
        tone={data?.out_of_stock_count === 0 ? 'success' : 'destructive'}
        to={data ? '/products?out_of_stock=true' : undefined}
        isLoading={isLoading}
        isError={isError}
      />
      <StatCard
        title="Low stock"
        value={data ? String(data.low_stock_count) : undefined}
        subValue={
          data
            ? data.low_stock_count > 0
              ? 'at or below reorder level'
              : 'All stocked'
            : undefined
        }
        icon={<TriangleAlert className="size-4" />}
        tone={data?.low_stock_count === 0 ? 'success' : 'warning'}
        to={data ? '/products?low_stock=true' : undefined}
        isLoading={isLoading}
        isError={isError}
      />
      <StatCard
        title="Open purchase orders"
        value={data ? String(data.open_purchase_orders.count) : undefined}
        subValue={
          data
            ? `${formatMoney(data.open_purchase_orders.outstanding_value)} outstanding`
            : undefined
        }
        icon={<ClipboardList className="size-4" />}
        tone="neutral"
        to={data ? '/purchase-orders' : undefined}
        badge={
          data && overdueCount > 0 ? (
            <Badge variant="out-of-stock">{overdueCount} overdue</Badge>
          ) : undefined
        }
        footer={
          data && data.open_purchase_orders.count > 0 ? (
            <div className="space-y-1">
              <div
                role="progressbar"
                aria-label={`${overdueCount} of ${data.open_purchase_orders.count} overdue purchase orders`}
                aria-valuemin={0}
                aria-valuemax={data.open_purchase_orders.count}
                aria-valuenow={Math.min(
                  overdueCount,
                  data.open_purchase_orders.count,
                )}
                aria-valuetext={`${overdueCount} of ${data.open_purchase_orders.count} overdue`}
                className="h-1.5 overflow-hidden rounded-full bg-surface-hover"
              >
                <div
                  className="h-full rounded-full bg-out-of-stock"
                  style={{
                    width: `${Math.min(
                      (overdueCount / data.open_purchase_orders.count) * 100,
                      100,
                    )}%`,
                  }}
                />
              </div>
              <p className="tabular-nums text-muted">
                {overdueCount} of {data.open_purchase_orders.count} overdue
              </p>
            </div>
          ) : undefined
        }
        isLoading={isLoading}
        isError={isError}
      />
      <StatCard
        title="Inventory value"
        value={data ? formatWholeDollar(data.stock_value.cost) : undefined}
        subValue={
          data ? `retail ${formatWholeDollar(data.stock_value.retail)}` : undefined
        }
        icon={<CircleDollarSign className="size-4" />}
        tone="neutral"
        to={data ? '/products' : undefined}
        isLoading={isLoading}
        isError={isError}
      />
    </div>
  )
}

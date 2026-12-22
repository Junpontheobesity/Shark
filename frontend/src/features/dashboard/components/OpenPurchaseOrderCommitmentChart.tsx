import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { formatDashboardDate, formatMoney } from '@/lib/formatters'
import type { DashboardOpenPurchaseOrder } from '../types'

export interface OpenPurchaseOrderChartRow {
  po_number: string
  supplier_name: string
  expected_date: string | null
  is_overdue: boolean
  outstanding_value: number
}

const openPurchaseOrderChartConfig = {
  outstanding_value: {
    label: 'Outstanding purchase cost (USD)',
    color: 'var(--color-accent)',
  },
} satisfies ChartConfig

export function buildOpenPurchaseOrderChartRows(
  purchaseOrders: readonly DashboardOpenPurchaseOrder[],
): OpenPurchaseOrderChartRow[] {
  return purchaseOrders.map((purchaseOrder) => ({
    po_number: purchaseOrder.po_number,
    supplier_name: purchaseOrder.supplier_name,
    expected_date: purchaseOrder.expected_date,
    is_overdue: purchaseOrder.is_overdue,
    outstanding_value: Number(purchaseOrder.outstanding_value),
  }))
}

export function OpenPurchaseOrderCommitmentChart({
  purchaseOrders,
}: {
  purchaseOrders: readonly DashboardOpenPurchaseOrder[]
}) {
  const chartRows = buildOpenPurchaseOrderChartRows(purchaseOrders).slice(0, 6)
  const chartHeight = Math.max(180, chartRows.length * 36)

  if (chartRows.length === 0) {
    return <p className="text-sm text-muted">No open purchase orders.</p>
  }

  const chartData = chartRows.map((purchaseOrder) => ({
    ...purchaseOrder,
    formattedValue: formatMoney(purchaseOrder.outstanding_value.toFixed(2)),
  }))

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">Outstanding purchase cost (USD)</p>
      <ChartContainer
        config={openPurchaseOrderChartConfig}
        role="img"
        aria-label="Outstanding purchase value by open purchase order"
        className="w-full"
        style={{ height: chartHeight }}
      >
        <BarChart
          accessibilityLayer
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 12, bottom: 20, left: 0 }}
        >
          <CartesianGrid
            horizontal={false}
            stroke="var(--color-border)"
            strokeDasharray="3 5"
          />
          <XAxis
            type="number"
            dataKey="outstanding_value"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value: number) =>
              new Intl.NumberFormat('en-US', {
                notation: 'compact',
                maximumFractionDigits: 1,
              }).format(value)
            }
            tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
            label={{
              value: 'USD',
              position: 'insideBottom',
              offset: -12,
              fill: 'var(--color-muted)',
            }}
          />
          <YAxis
            type="category"
            dataKey="po_number"
            width={104}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
          />
          <ChartTooltip
            cursor={{ fill: 'var(--color-border)', opacity: 0.25 }}
            content={<ChartTooltipContent className="glass-popover border border-glass-border shadow-sm" />}
          />
          <Bar
            dataKey="outstanding_value"
            fill="var(--color-outstanding_value)"
            radius={[0, 4, 4, 0]}
            maxBarSize={20}
          />
        </BarChart>
      </ChartContainer>
      <ul
        aria-label="Open purchase order chart details"
        className="grid gap-2 text-xs"
      >
        {chartRows.map((purchaseOrder) => (
          <li
            key={purchaseOrder.po_number}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"
          >
            <span className="min-w-0 text-muted">
              <span className="font-mono font-medium text-foreground">
                {purchaseOrder.po_number}
              </span>
              <span className="ml-2">{purchaseOrder.supplier_name}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-foreground">
              {formatMoney(purchaseOrder.outstanding_value.toFixed(2))}
            </span>
            <span className="flex shrink-0 items-center gap-2 text-muted tabular-nums">
              Expected: {formatDashboardDate(purchaseOrder.expected_date)}
              {purchaseOrder.is_overdue && (
                <span className="font-medium text-out-of-stock">
                  Overdue
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

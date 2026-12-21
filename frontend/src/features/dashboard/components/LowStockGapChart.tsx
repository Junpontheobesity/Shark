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
import type { DashboardLowStockProduct } from '../types'

const lowStockChartConfig = {
  quantity_on_hand: {
    label: 'On-hand quantity',
    color: 'var(--color-in-stock)',
  },
  reorder_level: {
    label: 'Reorder level',
    color: 'var(--color-primary)',
  },
} satisfies ChartConfig

export function getLowStockChartRows(
  rows: readonly DashboardLowStockProduct[],
): readonly DashboardLowStockProduct[] {
  return rows.slice(0, 6)
}

export function LowStockGapChart({
  rows,
}: {
  rows: readonly DashboardLowStockProduct[]
}) {
  const chartRows = getLowStockChartRows(rows)
  const chartHeight = Math.max(180, chartRows.length * 36)

  if (chartRows.length === 0) {
    return <p className="text-sm text-muted">No products need reorder.</p>
  }

  return (
    <div className="space-y-3">
      <ul
        aria-label="Reorder comparison chart legend"
        className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted"
      >
        {Object.entries(lowStockChartConfig).map(([key, config]) => (
          <li key={key} className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 rounded-sm"
              style={{ backgroundColor: config.color }}
            />
            {config.label}
          </li>
        ))}
      </ul>
      <ChartContainer
        config={lowStockChartConfig}
        role="img"
        aria-label="On-hand quantity and reorder level for products needing reorder"
        className="w-full"
        style={{ height: chartHeight }}
      >
        <BarChart
          accessibilityLayer
          data={chartRows}
          layout="vertical"
          margin={{ top: 4, right: 12, bottom: 8, left: 0 }}
          barGap={2}
        >
          <CartesianGrid
            horizontal={false}
            stroke="var(--color-border)"
            strokeDasharray="3 5"
          />
          <XAxis
            type="number"
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
            label={{
              value: 'Quantity (units)',
              position: 'insideBottom',
              offset: -4,
              fill: 'var(--color-muted)',
            }}
          />
          <YAxis
            type="category"
            dataKey="sku"
            width={96}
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
            dataKey="quantity_on_hand"
            fill="var(--color-quantity_on_hand)"
            radius={[0, 4, 4, 0]}
            maxBarSize={12}
          />
          <Bar
            dataKey="reorder_level"
            fill="var(--color-reorder_level)"
            radius={[0, 4, 4, 0]}
            maxBarSize={12}
          />
        </BarChart>
      </ChartContainer>
      <ul
        aria-label="Low-stock chart details"
        className="grid gap-2 text-xs"
      >
        {chartRows.map((product) => (
          <li
            key={product.product_id}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"
          >
            <span className="min-w-0 text-muted">
              <span className="font-medium text-foreground">{product.name}</span>
              <span className="ml-2 font-mono">{product.sku}</span>
            </span>
            <span className="shrink-0 tabular-nums text-foreground">
              {product.quantity_on_hand} on hand / {product.reorder_level}{' '}
              reorder level
            </span>
            <span className="shrink-0 font-medium tabular-nums text-out-of-stock">
              Shortfall: {product.shortfall}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

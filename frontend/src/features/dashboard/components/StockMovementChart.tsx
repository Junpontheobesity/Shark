import {
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import type { DashboardMovement } from '../types'
import {
  formatCompactNumber,
  getMovementTooltipRows,
  getMovementTotals,
  getXAxisInterval,
  getYAxisWidth,
  stockMovementChartConfig,
} from './stockMovementChartUtils'

interface StockMovementChartProps {
  movement: DashboardMovement
}

export function StockMovementChart({ movement }: StockMovementChartProps) {
  const chartData = movement.buckets.map((bucket) => {
    const tooltipRows = getMovementTooltipRows(bucket)

    return {
      bucket: tooltipRows.date,
      units_in: tooltipRows.received,
      units_out: tooltipRows.issued,
    }
  })
  const maximum = movement.buckets.reduce(
    (currentMaximum, bucket) =>
      Math.max(currentMaximum, bucket.units_in, bucket.units_out),
    0,
  )
  const yAxisWidth = getYAxisWidth(maximum)
  const totals = getMovementTotals(movement)

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <dl
          aria-label="Stock movement period totals"
          className="grid grid-cols-3 gap-x-5 text-xs text-muted"
        >
          <div>
            <dt>Received</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-in-stock">
              {totals.received}
            </dd>
          </div>
          <div>
            <dt>Issued</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-foreground">
              {totals.issued}
            </dd>
          </div>
          <div>
            <dt>Net</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-foreground">
              {totals.net > 0 ? `+${totals.net}` : totals.net}
            </dd>
          </div>
        </dl>
        <ul
          aria-label="Stock movement chart legend"
          className="ml-auto flex flex-wrap justify-end gap-x-5 gap-y-1 text-xs text-muted"
        >
          {Object.entries(stockMovementChartConfig).map(([key, config]) => (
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
      </div>
      <ChartContainer
        config={stockMovementChartConfig}
        role="img"
        aria-label={`Stock movement trend for the last ${movement.period_days} days, showing units received and issued`}
        className="h-64 min-h-64 min-w-0 md:h-72 md:min-h-72 xl:h-80 xl:min-h-80"
      >
        <LineChart
          accessibilityLayer
          data={chartData}
          margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--color-border)"
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="bucket"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={getXAxisInterval(movement.period_days)}
            tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tickMargin={4}
            width={yAxisWidth}
            tickFormatter={formatCompactNumber}
            tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
            label={{
              value: 'Units',
              angle: -90,
              position: 'insideLeft',
              fill: 'var(--color-muted)',
            }}
          />
          <ChartTooltip
            cursor={{
              stroke: 'var(--color-border-strong)',
              strokeDasharray: '3 3',
            }}
            content={
              <ChartTooltipContent className="glass-popover border border-glass-border shadow-sm" />
            }
          />
          <Line
            dataKey="units_in"
            stroke="var(--color-units_in)"
            strokeWidth={2}
            type="monotone"
            dot={false}
            activeDot={{ r: 4 }}
          />
          <Line
            dataKey="units_out"
            stroke="var(--color-units_out)"
            strokeWidth={2}
            type="monotone"
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ChartContainer>
    </div>
  )
}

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
  type ChartConfig,
} from '@/components/ui/chart'
import type {
  DashboardMovement,
  DashboardMovementDayBucket,
  DashboardMovementWeekBucket,
} from '../types'

interface StockMovementChartProps {
  movement: DashboardMovement
}

export const stockMovementChartConfig = {
  units_in: { label: 'Units received', color: 'var(--color-in-stock)' },
  units_out: { label: 'Units issued', color: 'var(--color-primary)' },
} satisfies ChartConfig

export function formatBucketLabel(value: string): string {
  const date = new Date(`${value}T00:00:00`)

  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
      }).format(date)
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  })
    .format(value)
    .replace(/K$/, 'k')
}

export function getYAxisWidth(maximum: number): number {
  const formattedMaximum = formatCompactNumber(maximum)
  return Math.max(40, formattedMaximum.length * 7 + 16)
}

export function getXAxisInterval(periodDays: number): number {
  if (periodDays === 7) return 0
  if (periodDays === 30) return 4
  return 1
}

export function getMovementTooltipRows(
  bucket:
    | DashboardMovementDayBucket
    | DashboardMovementWeekBucket,
): {
  date: string
  received: number
  issued: number
} {
  const date = 'date' in bucket ? bucket.date : bucket.week_start

  return {
    date: formatBucketLabel(date),
    received: bucket.units_in,
    issued: bucket.units_out,
  }
}

function getMovementTotals(movement: DashboardMovement): {
  received: number
  issued: number
  net: number
} {
  const totals = movement.buckets.reduce(
    (currentTotals, bucket) => ({
      received: currentTotals.received + bucket.units_in,
      issued: currentTotals.issued + bucket.units_out,
    }),
    { received: 0, issued: 0 },
  )

  return {
    ...totals,
    net: totals.received - totals.issued,
  }
}

export function StockMovementChart({
  movement,
}: StockMovementChartProps) {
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
    <div className="space-y-2">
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
        className="h-64 min-h-64 md:h-72 md:min-h-72 xl:h-80 xl:min-h-80"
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
            content={<ChartTooltipContent className="glass-popover border border-glass-border shadow-sm" />}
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

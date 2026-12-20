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
import type {
  DashboardMovement,
  DashboardMovementDayBucket,
  DashboardMovementWeekBucket,
} from '../types'

interface StockMovementChartProps {
  movement: DashboardMovement
}

export const stockMovementChartConfig = {
  units_in: { label: 'Units received', color: '#15803d' },
  units_out: { label: 'Units issued', color: '#b45309' },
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

  return (
    <div className="space-y-2">
      <ChartContainer
        config={stockMovementChartConfig}
        role="img"
        aria-label={`Stock movement for the last ${movement.period_days} days, showing units received and issued`}
        className="h-56 min-h-56"
      >
        <BarChart
          accessibilityLayer
          data={chartData}
          margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
          barGap={3}
        >
          <CartesianGrid vertical={false} strokeDasharray="2 4" />
          <XAxis
            dataKey="bucket"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={getXAxisInterval(movement.period_days)}
            tick={{ fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tickMargin={4}
            width={yAxisWidth}
            tickFormatter={formatCompactNumber}
            tick={{ fontSize: 11 }}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent />}
          />
          <Bar
            dataKey="units_in"
            fill="var(--color-units_in)"
            radius={[3, 3, 0, 0]}
            maxBarSize={18}
          />
          <Bar
            dataKey="units_out"
            fill="var(--color-units_out)"
            radius={[3, 3, 0, 0]}
            maxBarSize={18}
          />
        </BarChart>
      </ChartContainer>
      <ul
        aria-label="Stock movement chart legend"
        className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-slate-600"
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
  )
}

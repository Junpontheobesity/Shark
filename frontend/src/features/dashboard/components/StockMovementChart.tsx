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
import type { DashboardMovement } from '../types'

interface StockMovementChartProps {
  movement: DashboardMovement
}

const chartConfig = {
  units_in: { label: 'Units received', color: '#1e3a5f' },
  units_out: { label: 'Units issued', color: '#2563eb' },
} satisfies ChartConfig

function formatBucketLabel(value: string): string {
  const date = new Date(`${value}T00:00:00`)

  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
      }).format(date)
}

export function StockMovementChart({
  movement,
}: StockMovementChartProps) {
  const chartData = movement.buckets.map((bucket) => {
    const date = 'date' in bucket ? bucket.date : bucket.week_start

    return {
      bucket: formatBucketLabel(date),
      units_in: bucket.units_in,
      units_out: bucket.units_out,
    }
  })

  return (
    <div className="space-y-2">
      <ChartContainer
        config={chartConfig}
        role="img"
        aria-label={`Stock movement for the last ${movement.period_days} days, showing units received and issued`}
        className="h-56 min-h-56"
      >
        <BarChart
          accessibilityLayer
          data={chartData}
          margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
          barGap={3}
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="bucket"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval="preserveStartEnd"
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tickMargin={4}
            width={36}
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
        {Object.entries(chartConfig).map(([key, config]) => (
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

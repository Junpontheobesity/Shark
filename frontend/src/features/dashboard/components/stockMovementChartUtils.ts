import type { ChartConfig } from '@/components/ui/chart'
import type {
  DashboardMovement,
  DashboardMovementDayBucket,
  DashboardMovementWeekBucket,
} from '../types'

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
  bucket: DashboardMovementDayBucket | DashboardMovementWeekBucket,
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

export function getMovementTotals(movement: DashboardMovement): {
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

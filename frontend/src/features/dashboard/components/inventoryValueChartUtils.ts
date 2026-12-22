import type { ChartConfig } from '@/components/ui/chart'
import type { DashboardCategoryValue } from '../types'

const categoryPalette = [
  '#2563eb',
  '#0f766e',
  '#475569',
  '#15803d',
  '#b45309',
  '#4f46e5',
  '#0369a1',
  '#64748b',
  '#0d9488',
  '#1d4ed8',
  '#ca8a04',
  '#334155',
]

export const categoryChartConfig = {
  value: { label: 'Inventory value (USD)', color: 'var(--color-primary)' },
} satisfies ChartConfig

export function getInventoryValueTotal(
  categories: readonly DashboardCategoryValue[],
): number {
  return categories.reduce(
    (total, category) => total + Number(category.value),
    0,
  )
}

export function calculateCategoryShares(
  categories: readonly DashboardCategoryValue[],
): Array<
  DashboardCategoryValue & {
    share: number
    percentage: number
  }
> {
  const total = getInventoryValueTotal(categories)
  if (total <= 0) {
    return categories.map((category) => ({
      ...category,
      share: 0,
      percentage: 0,
    }))
  }

  const rawShares = categories.map((category, index) => {
    const rawPercentage = (Number(category.value) / total) * 100
    const scaled = rawPercentage * 10
    return {
      index,
      category,
      rawPercentage,
      tenths: Math.floor(scaled),
      remainder: scaled - Math.floor(scaled),
    }
  })

  let remainingTenths =
    1000 - rawShares.reduce((totalTenths, share) => totalTenths + share.tenths, 0)
  const allocationOrder = [...rawShares].sort(
    (left, right) =>
      right.remainder - left.remainder || left.index - right.index,
  )

  const allocatedTenths = new Map(
    rawShares.map((share) => [share.index, share.tenths]),
  )
  for (const share of allocationOrder) {
    if (remainingTenths <= 0) break
    allocatedTenths.set(
      share.index,
      (allocatedTenths.get(share.index) ?? 0) + 1,
    )
    remainingTenths -= 1
  }

  return rawShares.map((share) => ({
    ...share.category,
    share: share.rawPercentage,
    percentage: (allocatedTenths.get(share.index) ?? 0) / 10,
  }))
}

export function buildCategoryColorMap(
  categories: readonly DashboardCategoryValue[],
): Map<string, string> {
  const names = [
    ...new Set(categories.map((category) => category.category_name)),
  ].sort((left, right) => left.localeCompare(right))

  return new Map(
    names.map((name, index) => {
      if (index < categoryPalette.length) {
        return [name, categoryPalette[index]]
      }
      const hue = (index * 137.508) % 360
      return [name, `hsl(${hue} 65% 40%)`]
    }),
  )
}

export function getCategoryChartRows(
  categories: readonly DashboardCategoryValue[],
): DashboardCategoryValue[] {
  return [...categories].sort(
    (left, right) =>
      Number(right.value) - Number(left.value) ||
      left.category_name.localeCompare(right.category_name),
  )
}

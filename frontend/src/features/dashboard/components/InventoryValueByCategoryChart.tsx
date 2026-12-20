import { formatMoney } from '../formatters'
import type { DashboardCategoryValue } from '../types'

interface InventoryValueByCategoryChartProps {
  categories: readonly DashboardCategoryValue[]
}

const categoryPalette = [
  '#15803d',
  '#b45309',
  '#7c3aed',
  '#db2777',
  '#0f766e',
  '#dc2626',
  '#65a30d',
  '#0369a1',
  '#c2410c',
  '#9333ea',
  '#0891b2',
  '#4d7c0f',
]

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

  let remainingTenths = 1000 - rawShares.reduce(
    (totalTenths, share) => totalTenths + share.tenths,
    0,
  )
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
  const names = [...new Set(categories.map((category) => category.category_name))]
    .sort((left, right) => left.localeCompare(right))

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

export function getSegmentWidth(share: number): string {
  if (share <= 0) return '0%'
  if (share < 3) return '4px'
  return `${share}%`
}

export function InventoryValueByCategoryChart({
  categories,
}: InventoryValueByCategoryChartProps) {
  const categoryShares = calculateCategoryShares(categories)
  const categoryColors = buildCategoryColorMap(categories)
  const total = getInventoryValueTotal(categories)

  if (total <= 0) return null

  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs text-slate-500">Total inventory value</p>
        <p className="text-lg font-semibold tabular-nums text-slate-950">
          {formatMoney(total.toFixed(2))}
        </p>
      </div>
      <div
        role="img"
        aria-label="Inventory value by category distribution"
        data-testid="inventory-value-segments"
        className="flex h-4 w-full overflow-hidden rounded-sm bg-slate-100"
      >
        {categoryShares.map((category) => (
          <span
            key={category.category_id}
            data-testid={`category-segment-${category.category_id}`}
            aria-hidden="true"
            className="shrink-0"
            style={{
              width: getSegmentWidth(category.share),
              backgroundColor:
                categoryColors.get(category.category_name) ?? '#64748b',
            }}
          />
        ))}
      </div>
      <ul
        aria-label="Inventory value by category list"
        className="grid gap-2"
      >
        {categoryShares.map((category) => (
            <li
              key={category.category_id}
              className="flex min-w-0 items-center justify-between gap-3 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2 text-slate-600">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{
                    backgroundColor:
                      categoryColors.get(category.category_name) ?? '#64748b',
                  }}
                />
                <span className="truncate" title={category.category_name}>
                  {category.category_name}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 font-medium tabular-nums text-slate-900">
                <span>{formatMoney(category.value)}</span>
                <span className="text-slate-500">
                  {category.percentage.toFixed(1)}%
                </span>
              </span>
            </li>
        ))}
      </ul>
    </div>
  )
}

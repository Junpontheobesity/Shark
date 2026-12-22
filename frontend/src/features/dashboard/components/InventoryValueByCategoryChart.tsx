import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { formatMoney } from '@/lib/formatters'
import type { DashboardCategoryValue } from '../types'
import {
  buildCategoryColorMap,
  calculateCategoryShares,
  categoryChartConfig,
  getCategoryChartRows,
  getInventoryValueTotal,
} from './inventoryValueChartUtils'

interface InventoryValueByCategoryChartProps {
  categories: readonly DashboardCategoryValue[]
}

export function InventoryValueByCategoryChart({
  categories,
}: InventoryValueByCategoryChartProps) {
  const chartRows = getCategoryChartRows(categories)
  const categoryShares = calculateCategoryShares(chartRows)
  const categoryColors = buildCategoryColorMap(categories)
  const total = getInventoryValueTotal(categories)
  const chartData = categoryShares.map((category) => ({
    category_id: category.category_id,
    category_name: category.category_name,
    value: Number(category.value),
    formattedValue: formatMoney(category.value),
  }))
  const chartHeight = Math.max(180, chartRows.length * 34)
  const yAxisWidth = Math.min(
    140,
    Math.max(
      72,
      ...chartRows.map(
        (category) => Math.min(category.category_name.length, 16) * 7,
      ),
    ),
  )

  if (total <= 0) return null

  return (
    <div className="min-w-0 space-y-3">
      <div>
        <p className="text-xs text-muted">Total inventory value</p>
        <p className="text-lg font-semibold tabular-nums text-foreground">
          {formatMoney(total.toFixed(2))}
        </p>
      </div>
      <p className="text-xs text-muted">Highest to lowest - USD</p>
      <ChartContainer
        config={categoryChartConfig}
        role="img"
        aria-label="Inventory value by category"
        className="w-full min-w-0"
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
            dataKey="value"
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
              value: 'Inventory value (USD)',
              position: 'insideBottom',
              offset: -12,
              fill: 'var(--color-muted)',
            }}
          />
          <YAxis
            type="category"
            dataKey="category_name"
            width={yAxisWidth}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
          />
          <ChartTooltip
            cursor={{ fill: 'var(--color-border)', opacity: 0.25 }}
            content={
              <ChartTooltipContent className="glass-popover border border-glass-border shadow-sm" />
            }
          />
          <Bar
            dataKey="value"
            fill="var(--color-value)"
            radius={[0, 4, 4, 0]}
            maxBarSize={20}
          >
            {chartData.map((category) => (
              <Cell
                key={category.category_id}
                fill={
                  categoryColors.get(category.category_name) ??
                  'var(--color-muted)'
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
      <ul
        aria-label="Inventory value by category list"
        className="grid gap-2"
      >
        {categoryShares.map((category) => (
          <li
            key={category.category_id}
            className="flex min-w-0 items-center justify-between gap-3 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2 text-secondary">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-sm"
                style={{
                  backgroundColor:
                    categoryColors.get(category.category_name) ??
                    'var(--color-muted)',
                }}
              />
              <span className="truncate" title={category.category_name}>
                {category.category_name}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2 font-medium tabular-nums text-foreground">
              <span>{formatMoney(category.value)}</span>
              <span className="text-muted">
                {category.percentage.toFixed(1)}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

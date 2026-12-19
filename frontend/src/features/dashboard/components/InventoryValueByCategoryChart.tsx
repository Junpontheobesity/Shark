import { Cell, Pie, PieChart } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { formatMoney } from '../formatters'
import type { DashboardCategoryValue } from '../types'

interface InventoryValueByCategoryChartProps {
  categories: readonly DashboardCategoryValue[]
}

const categoryColors = [
  '#1e3a5f',
  '#1d4ed8',
  '#2563eb',
  '#3b82f6',
  '#60a5fa',
  '#93c5fd',
]

const chartConfig = {
  value: { label: 'Inventory value', color: '#1e3a5f' },
} satisfies ChartConfig

export function InventoryValueByCategoryChart({
  categories,
}: InventoryValueByCategoryChartProps) {
  const chartData = categories.map((category, index) => ({
    category_id: category.category_id,
    category_name: category.category_name,
    chart_value: Number(category.value),
    formattedValue: formatMoney(category.value),
    fill: categoryColors[index % categoryColors.length],
  }))

  return (
    <div className="grid min-w-0 grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,0.9fr)]">
      <ChartContainer
        config={chartConfig}
        role="img"
        aria-label={`${categories.length} inventory categories by stock cost value; values are listed alongside the chart`}
        className="h-56 min-h-56"
      >
        <PieChart accessibilityLayer>
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Pie
            data={chartData}
            dataKey="chart_value"
            nameKey="category_name"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={2}
            strokeWidth={2}
          >
            {chartData.map((category) => (
              <Cell
                key={category.category_id}
                fill={category.fill}
                stroke="white"
              />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul
        aria-label="Inventory value by category legend"
        className="grid max-h-56 gap-2 overflow-y-auto"
      >
        {chartData.map((category) => (
          <li
            key={category.category_id}
            className="flex min-w-0 items-center justify-between gap-3 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2 text-slate-600">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: category.fill }}
              />
              <span className="truncate" title={category.category_name}>
                {category.category_name}
              </span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-slate-900">
              {category.formattedValue}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

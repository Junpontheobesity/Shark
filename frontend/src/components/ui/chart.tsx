import {
  createContext,
  useContext,
  useId,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { ResponsiveContainer, Tooltip } from 'recharts'
import { cn } from '@/lib/utils'

export interface ChartConfigEntry {
  label?: ReactNode
  color?: string
}

export type ChartConfig = Record<string, ChartConfigEntry>

interface ChartContainerProps extends ComponentProps<'div'> {
  config: ChartConfig
  children: ComponentProps<typeof ResponsiveContainer>['children']
}

const ChartContext = createContext<ChartConfig | null>(null)

function useChartConfig() {
  const config = useContext(ChartContext)

  if (!config) {
    throw new Error('Chart components must be rendered inside ChartContainer.')
  }

  return config
}

export function ChartContainer({
  id,
  className,
  config,
  children,
  ...props
}: ChartContainerProps) {
  const generatedId = useId().replaceAll(':', '')
  const chartId = `chart-${id ?? generatedId}`
  const variables = Object.entries(config)
    .filter(([, entry]) => entry.color)
    .map(([key, entry]) => `--color-${key}: ${entry.color};`)
    .join('')

  return (
    <ChartContext.Provider value={config}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          'relative flex min-h-48 w-full justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted [&_.recharts-cartesian-grid_line]:stroke-border [&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none',
          className,
        )}
        {...props}
      >
        {variables && (
          <style>{`[data-chart="${chartId}"] { ${variables} }`}</style>
        )}
        <ResponsiveContainer minWidth={0}>{children}</ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

export const ChartTooltip = Tooltip

interface ChartTooltipDatum {
  dataKey?: string | number
  name?: string | number
  value?: string | number | null
  color?: string
  fill?: string
  type?: string
  payload?: unknown
}

interface ChartTooltipContentProps extends ComponentProps<'div'> {
  active?: boolean
  payload?: readonly ChartTooltipDatum[]
  label?: ReactNode
  hideLabel?: boolean
}

function payloadString(payload: unknown, key: string): string | undefined {
  if (typeof payload !== 'object' || payload === null || !(key in payload)) {
    return undefined
  }

  const value = Reflect.get(payload, key)
  return typeof value === 'string' ? value : undefined
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  hideLabel = false,
  className,
  ...props
}: ChartTooltipContentProps) {
  const config = useChartConfig()
  const items = payload?.filter((item) => item.type !== 'none') ?? []

  if (!active || items.length === 0) {
    return null
  }

  return (
    <div
      className={cn(
        'grid min-w-32 gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-md',
        className,
      )}
      {...props}
    >
      {!hideLabel && label != null && (
        <p className="font-medium text-foreground">{label}</p>
      )}
      <div className="grid gap-1.5">
        {items.map((item, index) => {
          const dataKey = String(item.dataKey ?? item.name ?? 'value')
          const itemName =
            item.name == null ? undefined : String(item.name)
          const itemLabel =
            itemName && itemName !== dataKey
              ? itemName
              : config[dataKey]?.label ?? itemName ?? dataKey
          const displayValue =
            payloadString(item.payload, 'formattedValue') ??
            (item.value == null
              ? ''
              : typeof item.value === 'number'
                ? item.value.toLocaleString()
                : item.value)
          const color =
            item.color ??
            item.fill ??
            payloadString(item.payload, 'fill')

          return (
            <div
              key={`${dataKey}-${index}`}
              className="flex items-center justify-between gap-4"
            >
              <span               className="flex min-w-0 items-center gap-2 text-secondary">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-sm"
                  style={color ? { backgroundColor: color } : undefined}
                />
                <span className="truncate">{itemLabel}</span>
              </span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {displayValue}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

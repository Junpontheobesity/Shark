import { Link } from 'react-router-dom'
import { ChevronDown, ClipboardList } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { AuthRole } from '@/features/auth/types'
import type { DashboardPeriod } from '../types'

const periods: readonly DashboardPeriod[] = [7, 30, 90]

export function DashboardQuickActions({ role }: { role: AuthRole | null }) {
  return (
    <nav
      aria-label="Quick actions"
      className="flex min-w-0 flex-wrap items-center gap-2"
    >
      {role === 'admin' && (
        <>
          <Link
            to="/purchase-orders/new"
            className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ClipboardList aria-hidden="true" className="size-4" />
            <span>New purchase order</span>
          </Link>
          <Link
            to="/products/new"
            className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Add product
          </Link>
        </>
      )}
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Stock actions"
            className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Stock actions
            <ChevronDown aria-hidden="true" className="size-4 text-muted" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={8} className="w-56 p-1.5">
          <div className="flex flex-col gap-0.5">
            <Link
              to="/purchase-orders"
              className="inline-flex h-9 items-center rounded-md px-2.5 text-sm font-medium text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Receive stock
            </Link>
            <Link
              to="/stock/issue"
              className="inline-flex h-9 items-center rounded-md px-2.5 text-sm font-medium text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Issue stock
            </Link>
            {role === 'admin' && (
              <div className="mt-1 border-t border-border pt-1">
                <Link
                  to="/stock/adjust"
                  className="inline-flex h-9 w-full items-center rounded-md px-2.5 text-sm font-medium text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Adjust stock
                </Link>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </nav>
  )
}

export function DashboardPeriodSwitcher({
  period,
  onChange,
}: {
  period: DashboardPeriod
  onChange: (period: DashboardPeriod) => void
}) {
  return (
    <div className="flex justify-start sm:justify-end">
      <div
        role="group"
        aria-label="Dashboard period"
        className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
      >
        {periods.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={period === option}
            onClick={() => onChange(option)}
            className={`min-h-8 whitespace-nowrap rounded-md px-3 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              period === option
                ? 'border border-border bg-surface text-foreground shadow-xs'
                : 'border border-transparent text-muted hover:text-foreground'
            }`}
          >
            {option} days
          </button>
        ))}
      </div>
    </div>
  )
}

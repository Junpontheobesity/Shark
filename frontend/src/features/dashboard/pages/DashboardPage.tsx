import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { Button } from '@/components/ui/button'
import { KpiCard } from '../components/KpiCard'
import { useDashboardSummary } from '../hooks'
import type { DashboardPeriod } from '../types'

const periods: DashboardPeriod[] = [7, 30, 90]

function money(value: string): string {
  return `$${value}`
}

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>(30)
  const { role } = useAuth()
  const summary = useDashboardSummary(period)

  const outOfStock =
    summary.data?.alert_counts.out_of_stock ??
    summary.data?.out_of_stock_count ??
    0
  const overduePurchaseOrders =
    summary.data?.alert_counts.overdue_purchase_orders ?? 0

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      {summary.isLoading && (
        <div
          role="status"
          aria-label="Loading summary"
          aria-busy="true"
          className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"
        >
          Loading dashboard summary...
        </div>
      )}

      {summary.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>Dashboard summary unavailable</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void summary.refetch()}
          >
            Retry
          </Button>
        </div>
      )}

      {!summary.isLoading &&
        !summary.isError &&
        (outOfStock > 0 || overduePurchaseOrders > 0) && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
            {outOfStock > 0 && (
              <Link
                to="/products?low_stock=true"
                className="font-medium text-amber-900 underline underline-offset-2"
              >
                {outOfStock}{' '}
                {outOfStock === 1
                  ? 'out-of-stock product'
                  : 'out-of-stock products'}
              </Link>
            )}
            {outOfStock > 0 && overduePurchaseOrders > 0 && (
              <span aria-hidden="true" className="text-amber-700">
                /
              </span>
            )}
            {overduePurchaseOrders > 0 && (
              <Link
                to="/purchase-orders"
                className="font-medium text-amber-900 underline underline-offset-2"
              >
                {overduePurchaseOrders}{' '}
                {overduePurchaseOrders === 1
                  ? 'overdue purchase order'
                  : 'overdue purchase orders'}
              </Link>
            )}
          </div>
        )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Stock Value"
          value={
            summary.data
              ? money(summary.data.stock_value.cost)
              : undefined
          }
          subValue={
            summary.data
              ? `Retail value: ${money(summary.data.stock_value.retail)}`
              : undefined
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
        <KpiCard
          title="Low / Out of Stock"
          value={
            summary.data
              ? String(summary.data.low_stock_count)
              : undefined
          }
          subValue={
            summary.data
              ? `${summary.data.out_of_stock_count} out of stock`
              : undefined
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
        <KpiCard
          title="Open Purchase Orders"
          value={
            summary.data
              ? String(summary.data.open_purchase_orders.count)
              : undefined
          }
          subValue={
            summary.data
              ? `${money(summary.data.open_purchase_orders.outstanding_value)} outstanding`
              : undefined
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
        <KpiCard
          title="Losses"
          value={
            summary.data
              ? money(summary.data.losses.amount)
              : undefined
          }
          subValue={`Last ${period} days`}
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          aria-label="Dashboard period"
          className="inline-flex rounded-md border border-slate-300 bg-white p-1"
        >
          {periods.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={period === option}
              onClick={() => setPeriod(option)}
              className={`rounded px-3 py-1.5 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                period === option
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {option} days
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/purchase-orders"
            className="inline-flex h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            Receive stock
          </Link>
          <Link
            to="/stock/issue"
            className="inline-flex h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            Issue stock
          </Link>
          {role === 'admin' && (
            <>
              <Link
                to="/purchase-orders/new"
                className="inline-flex h-11 items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                New Purchase Order
              </Link>
              <Button variant="outline" disabled>
                Adjust Stock
              </Button>
              <Link
                to="/products/new"
                className="inline-flex h-11 items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Add Product
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

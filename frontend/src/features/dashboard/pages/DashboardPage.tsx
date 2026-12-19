import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorState } from '@/components/QueryState'
import { useAuth } from '@/features/auth/useAuth'
import { Button } from '@/components/ui/button'
import {
  LowStockTable,
  OpenPurchaseOrdersTable,
  RecentActivityTable,
} from '../components/DashboardTables'
import { DashboardWidget } from '../components/DashboardWidget'
import { InventoryValueByCategoryChart } from '../components/InventoryValueByCategoryChart'
import { KpiCard } from '../components/KpiCard'
import { StockMovementChart } from '../components/StockMovementChart'
import {
  useDashboardLowStock,
  useDashboardMovement,
  useDashboardOpenPurchaseOrders,
  useDashboardRecentActivity,
  useDashboardSummary,
  useDashboardValueByCategory,
} from '../hooks'
import { formatMoney } from '../formatters'
import type { DashboardPeriod } from '../types'

const periods: DashboardPeriod[] = [7, 30, 90]

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>(30)
  const { role } = useAuth()
  const summary = useDashboardSummary(30)
  const movement = useDashboardMovement(period)
  const valueByCategory = useDashboardValueByCategory()
  const lowStock = useDashboardLowStock()
  const openPurchaseOrders = useDashboardOpenPurchaseOrders()
  const recentActivity = useDashboardRecentActivity()

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold text-slate-950">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inventory health and warehouse activity at a glance.
        </p>
      </header>

      {summary.isError && (
        <ErrorState
          message="Dashboard summary unavailable."
          onRetry={() => void summary.refetch()}
          retryLabel="Retry summary"
        />
      )}

      {summary.data &&
        summary.data.alert_counts.overdue_purchase_orders > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            <span className="font-medium">Needs attention</span>
            <span aria-hidden="true" className="text-amber-700">
              ·
            </span>
            <Link
              to="/purchase-orders"
              className="font-medium underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              {summary.data.alert_counts.overdue_purchase_orders}{' '}
              {summary.data.alert_counts.overdue_purchase_orders === 1
                ? 'overdue purchase order'
                : 'overdue purchase orders'}
            </Link>
          </div>
        )}

      <div
        role="group"
        aria-label="Inventory key performance indicators"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          title="Inventory cost value"
          value={
            summary.data
              ? formatMoney(summary.data.stock_value.cost)
              : undefined
          }
          subValue={
            summary.data
              ? `Retail value: ${formatMoney(summary.data.stock_value.retail)}`
              : undefined
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
        <KpiCard
          title="Low-stock products"
          value={
            summary.data
              ? String(summary.data.low_stock_count)
              : undefined
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
        <KpiCard
          title="Out-of-stock products"
          value={
            summary.data
              ? String(summary.data.out_of_stock_count)
              : undefined
          }
          footer={
            <Link
              to="/products?low_stock=true"
              className="font-medium text-primary underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              View products
            </Link>
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
        <KpiCard
          title="Open purchase orders"
          value={
            summary.data
              ? String(summary.data.open_purchase_orders.count)
              : undefined
          }
          subValue={
            summary.data
              ? `${formatMoney(summary.data.open_purchase_orders.outstanding_value)} outstanding`
              : undefined
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <DashboardWidget
          title="Stock movement"
          isLoading={movement.isLoading}
          isError={movement.isError}
          isEmpty={movement.data?.buckets.length === 0}
          emptyMessage="No stock movement has been recorded for this period."
          onRetry={() => void movement.refetch()}
          errorMessage="Stock movement could not be loaded."
          action={
            <div
              role="group"
              aria-label="Stock movement period"
              className="inline-flex rounded-md border border-slate-300 bg-white p-1"
            >
              {periods.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={period === option}
                  onClick={() => setPeriod(option)}
                  className={`min-h-11 rounded px-2.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                    period === option
                      ? 'bg-primary text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {option} days
                </button>
              ))}
            </div>
          }
        >
          {movement.data && (
            <StockMovementChart movement={movement.data} />
          )}
        </DashboardWidget>

        <DashboardWidget
          title="Inventory value by category"
          isLoading={valueByCategory.isLoading}
          isError={valueByCategory.isError}
          onRetry={() => void valueByCategory.refetch()}
          errorMessage="Category inventory values could not be loaded."
          isEmpty={valueByCategory.data?.length === 0}
          emptyMessage="No inventory value by category."
        >
          {valueByCategory.data && (
            <InventoryValueByCategoryChart
              categories={valueByCategory.data}
            />
          )}
        </DashboardWidget>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <DashboardWidget
          title="Low-stock products"
          isLoading={lowStock.isLoading}
          isError={lowStock.isError}
          onRetry={() => void lowStock.refetch()}
          errorMessage="Low-stock products could not be loaded."
          isEmpty={lowStock.data?.length === 0}
          emptyMessage="No products are currently low on stock."
        >
          {lowStock.data && <LowStockTable rows={lowStock.data} />}
        </DashboardWidget>

        <DashboardWidget
          title="Open purchase orders"
          isLoading={openPurchaseOrders.isLoading}
          isError={openPurchaseOrders.isError}
          onRetry={() => void openPurchaseOrders.refetch()}
          errorMessage="Open purchase orders could not be loaded."
          isEmpty={openPurchaseOrders.data?.length === 0}
          emptyMessage="There are no open purchase orders."
        >
          {openPurchaseOrders.data && (
            <OpenPurchaseOrdersTable rows={openPurchaseOrders.data} />
          )}
        </DashboardWidget>
      </div>

      <DashboardWidget
        title="Recent inventory activity"
        isLoading={recentActivity.isLoading}
        isError={recentActivity.isError}
        onRetry={() => void recentActivity.refetch()}
        errorMessage="Recent inventory activity could not be loaded."
        isEmpty={recentActivity.data?.length === 0}
        emptyMessage="No inventory activity has been recorded."
      >
        {recentActivity.data && (
          <RecentActivityTable rows={recentActivity.data} />
        )}
      </DashboardWidget>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/purchase-orders"
            className="inline-flex h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Receive stock
          </Link>
          <Link
            to="/stock/issue"
            className="inline-flex h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Issue stock
          </Link>
          {role === 'admin' && (
            <>
              <Link
                to="/purchase-orders/new"
                className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                New Purchase Order
              </Link>
              <Button variant="outline" disabled>
                Adjust Stock
              </Button>
              <Link
                to="/products/new"
                className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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

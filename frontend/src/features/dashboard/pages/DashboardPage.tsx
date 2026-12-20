import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  PackageX,
  TriangleAlert,
} from 'lucide-react'
import { ErrorState } from '@/components/QueryState'
import { useAuth } from '@/features/auth/useAuth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  NeedsReorderTable,
  OpenPurchaseOrdersTable,
  RecentActivityTable,
} from '../components/DashboardTables'
import { DashboardWidget } from '../components/DashboardWidget'
import {
  getInventoryValueTotal,
  InventoryValueByCategoryChart,
} from '../components/InventoryValueByCategoryChart'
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
import { formatMoney, formatWholeDollar } from '../formatters'
import type { DashboardMovement, DashboardPeriod } from '../types'

const periods: DashboardPeriod[] = [7, 30, 90]

function hasStockMovement(movement: DashboardMovement): boolean {
  return movement.buckets.some(
    (bucket) => bucket.units_in !== 0 || bucket.units_out !== 0,
  )
}

function getDaysOverdue(expectedDate: string | null): number | null {
  if (!expectedDate) return null

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expectedDate)
  if (!match) return null

  const expected = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  )
  const today = new Date()
  const todayUtc = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  )
  const days = Math.floor((todayUtc - expected.getTime()) / 86_400_000)

  return days > 0 ? days : null
}

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>(30)
  const { role } = useAuth()
  const summary = useDashboardSummary(30)
  const movement = useDashboardMovement(period)
  const valueByCategory = useDashboardValueByCategory()
  const lowStock = useDashboardLowStock()
  const openPurchaseOrders = useDashboardOpenPurchaseOrders()
  const recentActivity = useDashboardRecentActivity()
  const overduePurchaseOrders =
    openPurchaseOrders.data?.filter(
      (purchaseOrder) => purchaseOrder.is_overdue,
    ) ?? []
  const overdueCount =
    summary.data?.alert_counts.overdue_purchase_orders ?? 0
  const singleOverduePurchaseOrder =
    overdueCount === 1 ? overduePurchaseOrders[0] : undefined
  const singleOverdueDays = getDaysOverdue(
    singleOverduePurchaseOrder?.expected_date ?? null,
  )
  const movementIsEmpty =
    movement.data !== undefined && !hasStockMovement(movement.data)
  const categoryValuesAreEmpty =
    valueByCategory.data !== undefined &&
    (valueByCategory.data.length === 0 ||
      getInventoryValueTotal(valueByCategory.data) <= 0)

  return (
    <section className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Inventory health and warehouse activity at a glance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
          {role === 'admin' && (
            <Link
              to="/purchase-orders/new"
              className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              New purchase order
            </Link>
          )}
        </div>
      </header>

      {summary.isError && (
        <ErrorState
          message="Dashboard summary unavailable."
          onRetry={() => void summary.refetch()}
          retryLabel="Retry summary"
        />
      )}

      {summary.data && (
        <div
          aria-label="Inventory attention summary"
          className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border px-3 py-2 text-sm ${
            summary.data.out_of_stock_count > 0 ||
            summary.data.low_stock_count > 0 ||
            overdueCount > 0
              ? 'border-amber-200 bg-amber-50 text-amber-950'
              : 'border-emerald-200 bg-emerald-50 text-emerald-950'
          }`}
        >
          {summary.data.out_of_stock_count === 0 &&
          summary.data.low_stock_count === 0 &&
          overdueCount === 0 ? (
            <span className="font-medium">
              All stocked, no overdue POs
            </span>
          ) : (
            <>
              {summary.data.out_of_stock_count > 0 && (
                <Link
                  to="/products?out_of_stock=true"
                  className="font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                >
                  {summary.data.out_of_stock_count} out of stock
                </Link>
              )}
              {summary.data.low_stock_count > 0 && (
                <>
                  {summary.data.out_of_stock_count > 0 && (
                    <span aria-hidden="true">·</span>
                  )}
                  <Link
                    to="/products?low_stock=true"
                    className="font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                  >
                    {summary.data.low_stock_count} low stock
                  </Link>
                </>
              )}
              {overdueCount > 0 && (
                <>
                  {(summary.data.out_of_stock_count > 0 ||
                    summary.data.low_stock_count > 0) && (
                    <span aria-hidden="true">·</span>
                  )}
                  {overdueCount === 1 &&
                  singleOverduePurchaseOrder &&
                  singleOverdueDays ? (
                    <Link
                      to={`/purchase-orders/${singleOverduePurchaseOrder.id}`}
                      className="font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                    >
                      {singleOverduePurchaseOrder.po_number}{' '}
                      {singleOverdueDays} days overdue
                    </Link>
                  ) : (
                    <Link
                      to="/purchase-orders"
                      className="font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                    >
                      {overdueCount === 1
                        ? '1 overdue purchase order'
                        : `${overdueCount} POs overdue`}
                    </Link>
                  )}
                </>
              )}
            </>
          )}
        </div>
      )}

      <div
        role="group"
        aria-label="Inventory key performance indicators"
        className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          title="Out of stock"
          value={
            summary.data
              ? String(summary.data.out_of_stock_count)
              : undefined
          }
          subValue={
            summary.data
              ? summary.data.out_of_stock_count > 0
                ? 'needs reorder'
                : 'All stocked'
              : undefined
          }
          icon={<PackageX className="size-4" />}
          tone={
            summary.data?.out_of_stock_count === 0
              ? 'success'
              : 'destructive'
          }
          to={
            summary.data ? '/products?out_of_stock=true' : undefined
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
        <KpiCard
          title="Low stock"
          value={
            summary.data
              ? String(summary.data.low_stock_count)
              : undefined
          }
          subValue={
            summary.data
              ? summary.data.low_stock_count > 0
                ? 'at or below reorder level'
                : 'All stocked'
              : undefined
          }
          icon={<TriangleAlert className="size-4" />}
          tone={
            summary.data?.low_stock_count === 0 ? 'success' : 'warning'
          }
          to={summary.data ? '/products?low_stock=true' : undefined}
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
          icon={<ClipboardList className="size-4" />}
          tone="neutral"
          to={summary.data ? '/purchase-orders' : undefined}
          badge={
            summary.data && overdueCount > 0 ? (
              <Badge variant="destructive">{overdueCount} overdue</Badge>
            ) : undefined
          }
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
        <KpiCard
          title="Inventory value"
          value={
            summary.data
              ? formatWholeDollar(summary.data.stock_value.cost)
              : undefined
          }
          subValue={
            summary.data
              ? `retail ${formatWholeDollar(summary.data.stock_value.retail)}`
              : undefined
          }
          icon={<CircleDollarSign className="size-4" />}
          tone="neutral"
          to={summary.data ? '/products' : undefined}
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
      </div>

      <div
        data-testid="needs-reorder-layout"
        className="grid grid-cols-1 gap-4 xl:grid-cols-3"
      >
        <DashboardWidget
          title="Needs reorder"
          isLoading={lowStock.isLoading}
          isError={lowStock.isError}
          onRetry={() => void lowStock.refetch()}
          errorMessage="Products needing reorder could not be loaded."
          isEmpty={lowStock.data?.length === 0}
          emptyMessage="Nothing needs reordering"
          emptyIcon={
            <CheckCircle2
              className="size-6 text-success"
              aria-hidden="true"
            />
          }
          footer={
            <div className="flex flex-wrap gap-4 text-sm">
              <Link
                to="/products?out_of_stock=true"
                className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                View all out of stock
              </Link>
              <Link
                to="/products?low_stock=true"
                className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                View all low stock
              </Link>
            </div>
          }
          className="xl:col-span-2"
        >
          {lowStock.data && (
            <NeedsReorderTable rows={lowStock.data} role={role} />
          )}
        </DashboardWidget>

        <DashboardWidget
          title="Open purchase orders"
          isLoading={openPurchaseOrders.isLoading}
          isError={openPurchaseOrders.isError}
          onRetry={() => void openPurchaseOrders.refetch()}
          errorMessage="Open purchase orders could not be loaded."
          isEmpty={openPurchaseOrders.data?.length === 0}
          emptyMessage="There are no open purchase orders."
          className="xl:col-span-1"
        >
          {openPurchaseOrders.data && (
            <OpenPurchaseOrdersTable rows={openPurchaseOrders.data} />
          )}
        </DashboardWidget>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <DashboardWidget
          title="Stock movement"
          isLoading={movement.isLoading}
          isError={movement.isError}
          isEmpty={movementIsEmpty}
          emptyMessage={`No stock movement in the last ${period} days.`}
          onRetry={() => void movement.refetch()}
          errorMessage="Stock movement could not be loaded."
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
          isEmpty={categoryValuesAreEmpty}
          emptyMessage="No inventory value by category."
        >
          {valueByCategory.data && (
            <InventoryValueByCategoryChart
              categories={valueByCategory.data}
            />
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

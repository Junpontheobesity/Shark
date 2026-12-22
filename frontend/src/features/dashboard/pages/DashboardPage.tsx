import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronDown,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  PackageX,
  TriangleAlert,
} from 'lucide-react'
import { ErrorState } from '@/components/shared/QueryState'
import { useAuth } from '@/features/auth/useAuth'
import { Badge } from '@/components/ui/badge'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  NeedsReorderTable,
  OpenPurchaseOrdersTable,
  RecentActivityTimeline,
} from '../components/DashboardTables'
import { DashboardWidget } from '../components/DashboardWidget'
import { LowStockGapChart } from '../components/LowStockGapChart'
import { InventoryValueByCategoryChart } from '../components/InventoryValueByCategoryChart'
import { getInventoryValueTotal } from '../components/inventoryValueChartUtils'
import { KpiCard } from '../components/KpiCard'
import { OpenPurchaseOrderCommitmentChart } from '../components/OpenPurchaseOrderCommitmentChart'
import { StockMovementChart } from '../components/StockMovementChart'
import {
  useDashboardLowStock,
  useDashboardMovement,
  useDashboardOpenPurchaseOrders,
  useDashboardRecentActivity,
  useDashboardSummary,
  useDashboardValueByCategory,
} from '../hooks'
import {
  formatMoney,
  formatWholeDollar,
  getDaysOverdue,
} from '@/lib/formatters'
import type { DashboardMovement, DashboardPeriod } from '../types'

const periods: DashboardPeriod[] = [7, 30, 90]

function hasStockMovement(movement: DashboardMovement): boolean {
  return movement.buckets.some(
    (bucket) => bucket.units_in !== 0 || bucket.units_out !== 0,
  )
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
    <section className="space-y-4">
      <header className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Dashboard
            </h1>
            <p className="mt-0.5 text-sm text-secondary">
              Inventory health and warehouse activity at a glance.
            </p>
          </div>
          <nav
            aria-label="Quick actions"
            className="flex min-w-0 flex-wrap items-center gap-2"
          >
            {role === 'admin' && (
              <>
                <Link
                  to="/purchase-orders/new"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <ClipboardList aria-hidden="true" className="size-4" />
                  <span>New purchase order</span>
                </Link>
                <Link
                  to="/products/new"
                  className="inline-flex h-9 items-center justify-center rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Stock actions
                  <ChevronDown aria-hidden="true" className="size-4 text-muted" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                sideOffset={8}
                className="w-56 p-1.5"
              >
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
        </div>
        <div className="flex justify-start sm:justify-end">
          <div
            role="group"
            aria-label="Stock movement period"
            className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
          >
            {periods.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={period === option}
                onClick={() => setPeriod(option)}
                className={`min-h-8 rounded-md px-3 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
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
          className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg border border-l-[3px] px-3.5 py-2 text-sm ${
            summary.data.out_of_stock_count > 0 ||
            overdueCount > 0
              ? 'border-out-of-stock-border border-l-out-of-stock bg-out-of-stock-bg/70 text-out-of-stock'
              : summary.data.low_stock_count > 0
                ? 'border-low-stock-border border-l-low-stock bg-low-stock-bg/70 text-low-stock'
                : 'border-in-stock-border border-l-in-stock bg-in-stock-bg/70 text-in-stock'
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
                  className="font-medium tabular-nums underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                    className="font-medium tabular-nums underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                      className="font-mono text-xs font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {singleOverduePurchaseOrder.po_number}{' '}
                      {singleOverdueDays} days overdue
                    </Link>
                  ) : (
                    <Link
                      to="/purchase-orders"
                      className="font-medium tabular-nums underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
              <Badge variant="out-of-stock">{overdueCount} overdue</Badge>
            ) : undefined
          }
          footer={
            summary.data &&
            summary.data.open_purchase_orders.count > 0 ? (
              <div className="space-y-1">
                <div
                  role="progressbar"
                  aria-label={`${overdueCount} of ${summary.data.open_purchase_orders.count} overdue purchase orders`}
                  aria-valuemin={0}
                  aria-valuemax={
                    summary.data.open_purchase_orders.count
                  }
                  aria-valuenow={Math.min(
                    overdueCount,
                    summary.data.open_purchase_orders.count,
                  )}
                  aria-valuetext={`${overdueCount} of ${summary.data.open_purchase_orders.count} overdue`}
                  className="h-1.5 overflow-hidden rounded-full bg-surface-hover"
                >
                  <div
                    className="h-full rounded-full bg-out-of-stock"
                    style={{
                      width: `${Math.min(
                        (overdueCount /
                          summary.data.open_purchase_orders.count) *
                          100,
                        100,
                      )}%`,
                    }}
                  />
                </div>
                <p className="tabular-nums text-muted">
                  {overdueCount} of{' '}
                  {summary.data.open_purchase_orders.count} overdue
                </p>
              </div>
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
        data-testid="dashboard-chart-layout"
        className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12"
      >
        <DashboardWidget
          title="Stock movement"
          isLoading={movement.isLoading}
          isError={movement.isError}
          isEmpty={movementIsEmpty}
          emptyMessage={`No stock movement in the last ${period} days.`}
          onRetry={() => void movement.refetch()}
          errorMessage="Stock movement could not be loaded."
          className="min-w-0 min-h-[360px] md:col-span-2 xl:col-span-8 xl:min-h-[400px]"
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
          className="min-w-0 md:col-span-2 xl:col-span-4"
        >
          {valueByCategory.data && (
            <InventoryValueByCategoryChart
              categories={valueByCategory.data}
            />
          )}
        </DashboardWidget>

        <DashboardWidget
          title="Low-stock gap"
          isLoading={lowStock.isLoading}
          isError={lowStock.isError}
          onRetry={() => void lowStock.refetch()}
          errorMessage="Products needing reorder could not be loaded."
          isEmpty={lowStock.data?.length === 0}
          emptyMessage="Nothing needs reordering"
          emptyIcon={
            <CheckCircle2
              className="size-6 text-in-stock"
              aria-hidden="true"
            />
          }
          className="min-w-0 md:col-span-1 xl:col-span-6"
        >
          {lowStock.data && <LowStockGapChart rows={lowStock.data} />}
        </DashboardWidget>

        <DashboardWidget
          title="Open PO commitment"
          isLoading={openPurchaseOrders.isLoading}
          isError={openPurchaseOrders.isError}
          onRetry={() => void openPurchaseOrders.refetch()}
          errorMessage="Open purchase orders could not be loaded."
          isEmpty={openPurchaseOrders.data?.length === 0}
          emptyMessage="There are no open purchase orders."
          className="min-w-0 md:col-span-1 xl:col-span-6"
        >
          {openPurchaseOrders.data && (
            <OpenPurchaseOrderCommitmentChart
              purchaseOrders={openPurchaseOrders.data}
            />
          )}
        </DashboardWidget>
      </div>

      <div
        data-testid="needs-reorder-layout"
        className="grid grid-cols-1 gap-3 xl:grid-cols-2"
      >
        {lowStock.data !== undefined && (
          <section
            aria-labelledby="needs-reorder-details-heading"
            className="min-w-0 rounded-lg border border-border bg-surface p-4"
          >
            <h2
              id="needs-reorder-details-heading"
              className="mb-3 text-sm font-semibold tracking-tight text-foreground"
            >
              Needs reorder
            </h2>
            <NeedsReorderTable rows={lowStock.data} role={role} />
            <div className="mt-3 flex flex-wrap gap-4 border-t border-border pt-3 text-xs font-medium">
              <Link
                to="/products?out_of_stock=true"
                className="text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                View all out of stock
              </Link>
              <Link
                to="/products?low_stock=true"
                className="text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                View all low stock
              </Link>
            </div>
          </section>
        )}
        {openPurchaseOrders.data !== undefined && (
          <section
            aria-labelledby="open-purchase-order-details-heading"
            className="min-w-0 rounded-lg border border-border bg-surface p-4"
          >
            <h2
              id="open-purchase-order-details-heading"
              className="mb-3 text-sm font-semibold tracking-tight text-foreground"
            >
              Open purchase orders
            </h2>
            <OpenPurchaseOrdersTable rows={openPurchaseOrders.data} />
          </section>
        )}
      </div>

      <DashboardWidget
        title="Recent inventory activity"
        isLoading={recentActivity.isLoading}
        isError={recentActivity.isError}
        onRetry={() => void recentActivity.refetch()}
        errorMessage="Recent inventory activity could not be loaded."
        isEmpty={recentActivity.data?.length === 0}
        emptyMessage="No inventory activity has been recorded."
        action={
          <Link
            to="/stock/history"
            className="text-xs font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            View all
          </Link>
        }
      >
        {recentActivity.data && (
          <RecentActivityTimeline rows={recentActivity.data} />
        )}
      </DashboardWidget>
    </section>
  )
}

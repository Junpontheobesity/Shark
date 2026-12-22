import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorState } from '@/components/shared/QueryState'
import { useAuth } from '@/features/auth/useAuth'
import { DashboardAttentionBanner } from '../components/DashboardAttentionBanner'
import { DashboardKpiRow } from '../components/DashboardKpiRow'
import {
  DashboardPeriodSwitcher,
  DashboardQuickActions,
} from '../components/DashboardQuickActions'
import {
  NeedsReorderTable,
  OpenPurchaseOrdersTable,
  RecentActivityTimeline,
} from '../components/DashboardTables'
import { DashboardWidget } from '../components/DashboardWidget'
import { InventoryValueByCategoryChart } from '../components/InventoryValueByCategoryChart'
import { getInventoryValueTotal } from '../components/inventoryValueChartUtils'
import { StockMovementChart } from '../components/StockMovementChart'
import {
  useDashboardLowStock,
  useDashboardMovement,
  useDashboardOpenPurchaseOrders,
  useDashboardRecentActivity,
  useDashboardSummary,
  useDashboardValueByCategory,
} from '../hooks'
import type { DashboardMovement, DashboardPeriod } from '../types'

function hasStockMovement(movement: DashboardMovement): boolean {
  return movement.buckets.some(
    (bucket) => bucket.units_in !== 0 || bucket.units_out !== 0,
  )
}

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>(30)
  const { role } = useAuth()
  const summary = useDashboardSummary(period)
  const movement = useDashboardMovement(period)
  const valueByCategory = useDashboardValueByCategory()
  const lowStock = useDashboardLowStock()
  const openPurchaseOrders = useDashboardOpenPurchaseOrders()
  const recentActivity = useDashboardRecentActivity()

  const movementIsEmpty =
    movement.data !== undefined && !hasStockMovement(movement.data)
  const categoryValuesAreEmpty =
    valueByCategory.data !== undefined &&
    (valueByCategory.data.length === 0 ||
      getInventoryValueTotal(valueByCategory.data) <= 0)

  return (
    <section className="min-w-0 space-y-4">
      <div className="space-y-3">
        <PageHeader
          title="Dashboard"
          description="Inventory health and warehouse activity at a glance."
          actions={<DashboardQuickActions role={role} />}
        />
        <DashboardPeriodSwitcher period={period} onChange={setPeriod} />
      </div>

      {summary.isError && (
        <ErrorState
          message="Dashboard summary unavailable."
          onRetry={() => void summary.refetch()}
          retryLabel="Retry summary"
        />
      )}

      {summary.data && (
        <DashboardAttentionBanner
          summary={summary.data}
          openPurchaseOrders={openPurchaseOrders.data}
        />
      )}

      <DashboardKpiRow
        data={summary.data}
        isLoading={summary.isLoading}
        isError={summary.isError}
      />

      <div
        data-testid="dashboard-chart-layout"
        className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-12"
      >
        <DashboardWidget
          title="Stock movement"
          isLoading={movement.isLoading}
          isError={movement.isError}
          isEmpty={movementIsEmpty}
          emptyMessage={`No stock movement in the last ${period} days.`}
          onRetry={() => void movement.refetch()}
          errorMessage="Stock movement could not be loaded."
          className="min-h-[21rem] min-w-0 xl:col-span-8 xl:min-h-[23.5rem]"
        >
          {movement.data && <StockMovementChart movement={movement.data} />}
        </DashboardWidget>

        <DashboardWidget
          title="Inventory value by category"
          isLoading={valueByCategory.isLoading}
          isError={valueByCategory.isError}
          onRetry={() => void valueByCategory.refetch()}
          errorMessage="Category inventory values could not be loaded."
          isEmpty={categoryValuesAreEmpty}
          emptyMessage="No inventory value by category."
          className="min-w-0 xl:col-span-4"
        >
          {valueByCategory.data && (
            <InventoryValueByCategoryChart categories={valueByCategory.data} />
          )}
        </DashboardWidget>
      </div>

      <div
        data-testid="needs-reorder-layout"
        className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2"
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
            <CheckCircle2 className="size-6 text-in-stock" aria-hidden="true" />
          }
          footer={
            <div className="flex flex-wrap gap-4 text-xs font-medium">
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
          }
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

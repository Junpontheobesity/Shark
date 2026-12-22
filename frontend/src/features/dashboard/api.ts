import { apiClient } from '@/features/auth/api'
import type {
  DashboardCategoryValue,
  DashboardLowStockProduct,
  DashboardMovement,
  DashboardOpenPurchaseOrder,
  DashboardPeriod,
  DashboardRecentActivity,
  DashboardSummary,
} from './types'

export async function getDashboardSummary(
  period: DashboardPeriod,
): Promise<DashboardSummary> {
  const response = await apiClient.get<DashboardSummary>(
    '/dashboard/summary/',
    { params: { period } },
  )
  return response.data
}

export async function getDashboardMovement(
  period: DashboardPeriod,
): Promise<DashboardMovement> {
  const response = await apiClient.get<DashboardMovement>(
    '/dashboard/movement/',
    { params: { period } },
  )
  return response.data
}

export async function getDashboardValueByCategory(): Promise<
  DashboardCategoryValue[]
> {
  const response = await apiClient.get<DashboardCategoryValue[]>(
    '/dashboard/value-by-category/',
  )
  return response.data
}

export async function getDashboardLowStock(): Promise<
  DashboardLowStockProduct[]
> {
  const response = await apiClient.get<DashboardLowStockProduct[]>(
    '/dashboard/low-stock/',
  )
  return response.data
}

export async function getDashboardOpenPurchaseOrders(): Promise<
  DashboardOpenPurchaseOrder[]
> {
  const response = await apiClient.get<DashboardOpenPurchaseOrder[]>(
    '/dashboard/open-purchase-orders/',
  )
  return response.data
}

export async function getDashboardRecentActivity(): Promise<
  DashboardRecentActivity[]
> {
  const response = await apiClient.get<DashboardRecentActivity[]>(
    '/dashboard/recent-activity/',
  )
  return response.data
}

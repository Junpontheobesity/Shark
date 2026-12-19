import { useQuery } from '@tanstack/react-query'
import {
  getDashboardLowStock,
  getDashboardMovement,
  getDashboardOpenPurchaseOrders,
  getDashboardRecentActivity,
  getDashboardSummary,
  getDashboardValueByCategory,
} from './api'
import type { DashboardPeriod } from './types'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: (period: DashboardPeriod) =>
    ['dashboard', 'summary', period] as const,
  movement: (period: DashboardPeriod) =>
    ['dashboard', 'movement', period] as const,
  valueByCategory: () => ['dashboard', 'value-by-category'] as const,
  lowStock: () => ['dashboard', 'low-stock'] as const,
  openPurchaseOrders: () =>
    ['dashboard', 'open-purchase-orders'] as const,
  recentActivity: () => ['dashboard', 'recent-activity'] as const,
}

export function useDashboardSummary(period: DashboardPeriod) {
  return useQuery({
    queryKey: dashboardKeys.summary(period),
    queryFn: () => getDashboardSummary(period),
  })
}

export function useDashboardMovement(period: DashboardPeriod) {
  return useQuery({
    queryKey: dashboardKeys.movement(period),
    queryFn: () => getDashboardMovement(period),
  })
}

export function useDashboardValueByCategory() {
  return useQuery({
    queryKey: dashboardKeys.valueByCategory(),
    queryFn: getDashboardValueByCategory,
  })
}

export function useDashboardLowStock() {
  return useQuery({
    queryKey: dashboardKeys.lowStock(),
    queryFn: getDashboardLowStock,
  })
}

export function useDashboardOpenPurchaseOrders() {
  return useQuery({
    queryKey: dashboardKeys.openPurchaseOrders(),
    queryFn: getDashboardOpenPurchaseOrders,
  })
}

export function useDashboardRecentActivity() {
  return useQuery({
    queryKey: dashboardKeys.recentActivity(),
    queryFn: getDashboardRecentActivity,
  })
}

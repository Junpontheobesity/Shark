import type { PropsWithChildren } from 'react'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
}))

vi.mock('@/features/auth/api', () => ({
  apiClient: {
    get: mocks.get,
  },
}))

import {
  getDashboardLowStock,
  getDashboardMovement,
  getDashboardOpenPurchaseOrders,
  getDashboardRecentActivity,
  getDashboardSummary,
  getDashboardValueByCategory,
} from './api'
import {
  dashboardKeys,
  useDashboardLowStock,
  useDashboardMovement,
  useDashboardOpenPurchaseOrders,
  useDashboardRecentActivity,
  useDashboardSummary,
  useDashboardValueByCategory,
} from './hooks'
import type { DashboardMovement, DashboardSummary } from './types'

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return function Wrapper({ children }: PropsWithChildren) {
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      children,
    )
  }
}

describe('dashboard data layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requests the selected period and preserves the summary response', async () => {
    const summary: DashboardSummary = {
      period_days: 30,
      stock_value: { cost: '1250.00', retail: '1800.00' },
      low_stock_count: 4,
      out_of_stock_count: 2,
      open_purchase_orders: {
        count: 3,
        outstanding_value: '640.00',
      },
      losses: { amount: '75.00' },
      alert_counts: {
        out_of_stock: 2,
        overdue_purchase_orders: 1,
      },
    }
    mocks.get.mockResolvedValue({ data: summary })

    await expect(getDashboardSummary(30)).resolves.toEqual(summary)
    expect(mocks.get).toHaveBeenCalledWith('/dashboard/summary/', {
      params: { period: 30 },
    })
  })

  it('requests movement with the selected period', async () => {
    const weeklyMovement: DashboardMovement = {
      period_days: 90,
      bucket: 'week',
      buckets: [{ week_start: '2026-01-05', units_in: 12, units_out: 5 }],
    }
    const dailyMovement: DashboardMovement = {
      period_days: 7,
      bucket: 'day',
      buckets: [{ date: '2026-01-05', units_in: 12, units_out: 5 }],
    }
    mocks.get
      .mockResolvedValueOnce({ data: weeklyMovement })
      .mockResolvedValueOnce({ data: dailyMovement })

    await expect(getDashboardMovement(90)).resolves.toEqual(weeklyMovement)
    expect(mocks.get).toHaveBeenCalledWith('/dashboard/movement/', {
      params: { period: 90 },
    })
    await expect(getDashboardMovement(7)).resolves.toEqual(dailyMovement)
    expect(mocks.get).toHaveBeenLastCalledWith('/dashboard/movement/', {
      params: { period: 7 },
    })
  })

  it('requests snapshot widgets without period parameters', async () => {
    const requests = [
      [
        getDashboardValueByCategory,
        '/dashboard/value-by-category/',
        [{ category_id: 1, category_name: 'Phones', value: '1150.00' }],
      ],
      [
        getDashboardLowStock,
        '/dashboard/low-stock/',
        [{
          product_id: 2,
          sku: 'PHONE-002',
          name: 'Example Phone',
          quantity_on_hand: 3,
          reorder_level: 5,
          shortfall: 2,
          on_order: 4,
        }],
      ],
      [
        getDashboardOpenPurchaseOrders,
        '/dashboard/open-purchase-orders/',
        [{
          id: 8,
          po_number: 'PO-000008',
          status: 'PARTIALLY_RECEIVED',
          supplier_name: 'Example Supplier',
          expected_date: null,
          is_overdue: false,
          outstanding_quantity: 12,
          outstanding_value: '240.00',
        }],
      ],
      [
        getDashboardRecentActivity,
        '/dashboard/recent-activity/',
        [{
          id: 20,
          doc_number: 'RCV-000020',
          doc_type: 'RECEIPT',
          reason_code: null,
          units: 10,
          created_by: 'admin',
          created_at: '2026-01-10T08:30:00Z',
        }],
      ],
    ] as const

    for (const [request, path, data] of requests) {
      mocks.get.mockResolvedValueOnce({ data })

      await expect(request()).resolves.toEqual(data)
      expect(mocks.get).toHaveBeenLastCalledWith(path)
    }
  })

  it('uses separate query keys for each widget and selected period', () => {
    expect(dashboardKeys.summary(7)).toEqual([
      'dashboard',
      'summary',
      7,
    ])
    expect(dashboardKeys.movement(90)).toEqual([
      'dashboard',
      'movement',
      90,
    ])
    expect(dashboardKeys.valueByCategory()).toEqual([
      'dashboard',
      'value-by-category',
    ])
    expect(dashboardKeys.lowStock()).toEqual(['dashboard', 'low-stock'])
    expect(dashboardKeys.openPurchaseOrders()).toEqual([
      'dashboard',
      'open-purchase-orders',
    ])
    expect(dashboardKeys.recentActivity()).toEqual([
      'dashboard',
      'recent-activity',
    ])
  })

  it('loads each widget through its independent query hook', async () => {
    mocks.get.mockResolvedValue({ data: [] })

    const { result } = renderHook(
      () => ({
        summary: useDashboardSummary(30),
        movement: useDashboardMovement(7),
        categoryValue: useDashboardValueByCategory(),
        lowStock: useDashboardLowStock(),
        openPurchaseOrders: useDashboardOpenPurchaseOrders(),
        recentActivity: useDashboardRecentActivity(),
      }),
      { wrapper: createWrapper() },
    )

    await waitFor(() => {
      expect(result.current.summary.isSuccess).toBe(true)
      expect(result.current.movement.isSuccess).toBe(true)
      expect(result.current.categoryValue.isSuccess).toBe(true)
      expect(result.current.lowStock.isSuccess).toBe(true)
      expect(result.current.openPurchaseOrders.isSuccess).toBe(true)
      expect(result.current.recentActivity.isSuccess).toBe(true)
    })

    expect(mocks.get).toHaveBeenCalledTimes(6)
    expect(mocks.get).toHaveBeenCalledWith('/dashboard/summary/', {
      params: { period: 30 },
    })
    expect(mocks.get).toHaveBeenCalledWith('/dashboard/movement/', {
      params: { period: 7 },
    })
    expect(mocks.get).toHaveBeenCalledWith(
      '/dashboard/value-by-category/',
    )
    expect(mocks.get).toHaveBeenCalledWith('/dashboard/low-stock/')
    expect(mocks.get).toHaveBeenCalledWith(
      '/dashboard/open-purchase-orders/',
    )
    expect(mocks.get).toHaveBeenCalledWith(
      '/dashboard/recent-activity/',
    )
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
}))

vi.mock('@/features/auth/api', () => ({
  apiClient: {
    get: mocks.get,
  },
}))

import { getDashboardSummary } from './api'
import { dashboardKeys } from './hooks'

describe('dashboard summary API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requests the selected period and preserves the summary response', async () => {
    const summary = {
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
    expect(mocks.get).toHaveBeenCalledWith('/dashboard/summary', {
      params: { period: 30 },
    })
  })

  it('creates a period-specific query key', () => {
    expect(dashboardKeys.summary(7)).toEqual([
      'dashboard',
      'summary',
      7,
    ])
  })
})

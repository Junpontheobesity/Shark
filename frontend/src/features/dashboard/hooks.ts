import { useQuery } from '@tanstack/react-query'
import { getDashboardSummary } from './api'
import type { DashboardPeriod } from './types'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: (period: DashboardPeriod) =>
    ['dashboard', 'summary', period] as const,
}

export function useDashboardSummary(period: DashboardPeriod) {
  return useQuery({
    queryKey: dashboardKeys.summary(period),
    queryFn: () => getDashboardSummary(period),
  })
}

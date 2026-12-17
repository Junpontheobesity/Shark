import { apiClient } from '@/features/auth/api'
import type { DashboardPeriod, DashboardSummary } from './types'

export async function getDashboardSummary(
  period: DashboardPeriod,
): Promise<DashboardSummary> {
  const response = await apiClient.get<DashboardSummary>(
    '/dashboard/summary',
    { params: { period } },
  )
  return response.data
}

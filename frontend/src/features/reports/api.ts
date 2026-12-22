import { apiClient } from '@/features/auth/api'
import type {
  LowStockRow,
  PaginatedReport,
  StockOnHandRow,
} from './types'

export interface ReportParams {
  page: number
  pageSize: number
  categoryId?: number
}

function reportParams(params: ReportParams): Record<string, number> {
  const query: Record<string, number> = {
    page: params.page,
    page_size: params.pageSize,
  }
  if (params.categoryId !== undefined) {
    query.category = params.categoryId
  }
  return query
}

export async function getStockOnHandReport(
  params: ReportParams,
): Promise<PaginatedReport<StockOnHandRow>> {
  const response = await apiClient.get<PaginatedReport<StockOnHandRow>>(
    '/reports/stock-on-hand/',
    { params: reportParams(params) },
  )
  return response.data
}

export async function getLowStockReport(
  params: ReportParams,
): Promise<PaginatedReport<LowStockRow>> {
  const response = await apiClient.get<PaginatedReport<LowStockRow>>(
    '/reports/low-stock/',
    { params: reportParams(params) },
  )
  return response.data
}

import { useQuery } from '@tanstack/react-query'
import {
  getLowStockReport,
  getStockOnHandReport,
  type ReportParams,
} from './api'

export const reportKeys = {
  all: ['reports'] as const,
  stockOnHand: (params: ReportParams) =>
    ['reports', 'stock-on-hand', params] as const,
  lowStock: (params: ReportParams) =>
    ['reports', 'low-stock', params] as const,
}

export function useStockOnHandReport(params: ReportParams) {
  return useQuery({
    queryKey: reportKeys.stockOnHand(params),
    queryFn: () => getStockOnHandReport(params),
  })
}

export function useLowStockReport(params: ReportParams) {
  return useQuery({
    queryKey: reportKeys.lowStock(params),
    queryFn: () => getLowStockReport(params),
  })
}

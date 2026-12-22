import { reportKeys } from '@/lib/queryKeys'
import { useQuery } from '@tanstack/react-query'
import {
  getLowStockReport,
  getStockOnHandReport,
  type ReportParams,
} from './api'

export { reportKeys }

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

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import {
  dashboardKeys,
  productKeys,
  purchaseOrderKeys,
  reportKeys,
  stockKeys,
} from '@/lib/queryKeys'
import {
  adjustStock,
  getStockDocument,
  getStockDocuments,
  getStockTransactions,
  issueStock,
  receiveStock,
} from './api'
import type {
  AdjustmentInput,
  IssueInput,
  ReceiptInput,
  StockDocumentListParams,
  StockTransactionListParams,
} from './types'

export { dashboardKeys, stockKeys }

export type StockMutationSuccessKind = 'receipt' | 'issue' | 'adjustment'

export function invalidateStockSuccess(
  queryClient: QueryClient,
  kind: StockMutationSuccessKind,
): void {
  void queryClient.invalidateQueries({ queryKey: stockKeys.all })
  void queryClient.invalidateQueries({ queryKey: productKeys.all })
  void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
  void queryClient.invalidateQueries({ queryKey: reportKeys.all })

  if (kind === 'receipt') {
    void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all })
  }
}

export function useReceiveStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReceiptInput) => receiveStock(input),
    onSuccess: () => invalidateStockSuccess(queryClient, 'receipt'),
  })
}

export function useIssueStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: IssueInput) => issueStock(input),
    onSuccess: () => invalidateStockSuccess(queryClient, 'issue'),
  })
}

export function useAdjustStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: AdjustmentInput) => adjustStock(input),
    onSuccess: () => invalidateStockSuccess(queryClient, 'adjustment'),
  })
}

export function useStockDocuments(
  params: StockDocumentListParams = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: stockKeys.documentList(params),
    queryFn: () => getStockDocuments(params),
    enabled: options.enabled ?? true,
  })
}

export function useStockDocument(id: number) {
  return useQuery({
    queryKey: stockKeys.document(id),
    queryFn: () => getStockDocument(id),
    enabled: Number.isInteger(id) && id > 0,
  })
}

export function useStockTransactions(
  params: StockTransactionListParams = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: stockKeys.transactionList(params),
    queryFn: () => getStockTransactions(params),
    enabled: options.enabled ?? true,
  })
}

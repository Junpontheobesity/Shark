import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { productKeys } from '@/features/products/hooks'
import { purchaseOrderKeys } from '@/features/purchase-orders/hooks'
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

export const stockKeys = {
  all: ['stock'] as const,
  documents: () => ['stock', 'documents'] as const,
  documentList: (params: StockDocumentListParams) =>
    ['stock', 'documents', 'list', params] as const,
  documentDetail: () => ['stock', 'documents', 'detail'] as const,
  document: (id: number) =>
    ['stock', 'documents', 'detail', id] as const,
  transactions: () => ['stock', 'transactions'] as const,
  transactionList: (params: StockTransactionListParams) =>
    ['stock', 'transactions', 'list', params] as const,
}

export const dashboardKeys = {
  all: ['dashboard'] as const,
}

export type StockMutationSuccessKind = 'receipt' | 'issue' | 'adjustment'

export function invalidateStockSuccess(
  queryClient: QueryClient,
  kind: StockMutationSuccessKind,
): void {
  void queryClient.invalidateQueries({ queryKey: stockKeys.all })
  void queryClient.invalidateQueries({ queryKey: productKeys.all })
  void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })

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

export function useStockDocuments(params: StockDocumentListParams = {}) {
  return useQuery({
    queryKey: stockKeys.documentList(params),
    queryFn: () => getStockDocuments(params),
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
) {
  return useQuery({
    queryKey: stockKeys.transactionList(params),
    queryFn: () => getStockTransactions(params),
  })
}

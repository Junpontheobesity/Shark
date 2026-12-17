import { apiClient } from '@/features/auth/api'
import type {
  AdjustmentInput,
  IssueInput,
  ReceiptInput,
  StockDocument,
  StockDocumentDetail,
  StockDocumentListParams,
  StockDocumentPage,
  StockTransactionListParams,
  StockTransactionPage,
} from './types'

export async function receiveStock(
  input: ReceiptInput,
): Promise<StockDocument> {
  const response = await apiClient.post<StockDocument>(
    '/stock/receipts/',
    input,
  )
  return response.data
}

export async function issueStock(input: IssueInput): Promise<StockDocument> {
  const response = await apiClient.post<StockDocument>(
    '/stock/issues/',
    input,
  )
  return response.data
}

export async function adjustStock(
  input: AdjustmentInput,
): Promise<StockDocument> {
  const response = await apiClient.post<StockDocument>(
    '/stock/adjustments/',
    input,
  )
  return response.data
}

export async function getStockDocuments(
  params: StockDocumentListParams = {},
): Promise<StockDocumentPage> {
  const query: Record<string, number | string> = {}
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size
  if (params.po !== undefined) query.po = params.po
  if (params.doc_type !== undefined) query.doc_type = params.doc_type
  if (params.product !== undefined) query.product = params.product
  if (params.type !== undefined) query.type = params.type
  if (params.date_from !== undefined) query.date_from = params.date_from
  if (params.date_to !== undefined) query.date_to = params.date_to

  const response = await apiClient.get<StockDocumentPage>(
    '/stock/documents/',
    { params: query },
  )
  return response.data
}

export async function getStockDocument(
  id: number,
): Promise<StockDocumentDetail> {
  const response = await apiClient.get<StockDocumentDetail>(
    `/stock/documents/${id}/`,
  )
  return response.data
}

export async function getStockTransactions(
  params: StockTransactionListParams = {},
): Promise<StockTransactionPage> {
  const query: Record<string, string | number> = {}
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size
  if (params.product !== undefined) query.product = params.product
  if (params.type !== undefined) query.type = params.type
  if (params.date_from !== undefined) query.date_from = params.date_from
  if (params.date_to !== undefined) query.date_to = params.date_to
  if (params.user !== undefined) query.user = params.user

  const response = await apiClient.get<StockTransactionPage>(
    '/stock/transactions/',
    { params: query },
  )
  return response.data
}

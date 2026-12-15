import { apiClient } from '@/features/auth/api'
import type {
  PurchaseOrder,
  PurchaseOrderInput,
  PurchaseOrderListParams,
  PurchaseOrderPage,
  PurchaseOrderUpdateInput,
} from './types'

export async function getPurchaseOrders(
  params: PurchaseOrderListParams = {},
): Promise<PurchaseOrderPage> {
  const query: Record<string, string | number> = {}
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size
  if (params.status !== undefined) query.status = params.status
  if (params.supplier !== undefined) query.supplier = params.supplier

  const response = await apiClient.get<PurchaseOrderPage>(
    '/purchase-orders/',
    { params: query },
  )
  return response.data
}

export async function getPurchaseOrder(id: number): Promise<PurchaseOrder> {
  const response = await apiClient.get<PurchaseOrder>(
    `/purchase-orders/${id}/`,
  )
  return response.data
}

export async function createPurchaseOrder(
  input: PurchaseOrderInput,
): Promise<PurchaseOrder> {
  const response = await apiClient.post<PurchaseOrder>(
    '/purchase-orders/',
    input,
  )
  return response.data
}

export async function updatePurchaseOrder(
  id: number,
  input: PurchaseOrderUpdateInput,
): Promise<PurchaseOrder> {
  const response = await apiClient.patch<PurchaseOrder>(
    `/purchase-orders/${id}/`,
    input,
  )
  return response.data
}

export async function markPurchaseOrderOrdered(
  id: number,
): Promise<PurchaseOrder> {
  const response = await apiClient.post<PurchaseOrder>(
    `/purchase-orders/${id}/mark-ordered/`,
  )
  return response.data
}

export async function cancelPurchaseOrder(
  id: number,
): Promise<PurchaseOrder> {
  const response = await apiClient.post<PurchaseOrder>(
    `/purchase-orders/${id}/cancel/`,
  )
  return response.data
}

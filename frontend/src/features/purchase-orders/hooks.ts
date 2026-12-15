import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  getPurchaseOrder,
  getPurchaseOrders,
  markPurchaseOrderOrdered,
  updatePurchaseOrder,
} from './api'
import type {
  PurchaseOrderInput,
  PurchaseOrderListParams,
  PurchaseOrderUpdateInput,
} from './types'

export const purchaseOrderKeys = {
  all: ['purchase-orders'] as const,
  lists: () => ['purchase-orders', 'list'] as const,
  list: (params: PurchaseOrderListParams) =>
    ['purchase-orders', 'list', params] as const,
  details: () => ['purchase-orders', 'detail'] as const,
  detail: (id: number) => ['purchase-orders', 'detail', id] as const,
}

export function usePurchaseOrders(params: PurchaseOrderListParams = {}) {
  return useQuery({
    queryKey: purchaseOrderKeys.list(params),
    queryFn: () => getPurchaseOrders(params),
  })
}

export function usePurchaseOrder(id: number) {
  return useQuery({
    queryKey: purchaseOrderKeys.detail(id),
    queryFn: () => getPurchaseOrder(id),
    enabled: Number.isInteger(id) && id > 0,
  })
}

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PurchaseOrderInput) => createPurchaseOrder(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.lists() })
    },
  })
}

export function useUpdatePurchaseOrder(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PurchaseOrderUpdateInput) =>
      updatePurchaseOrder(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.lists() })
      void queryClient.invalidateQueries({
        queryKey: purchaseOrderKeys.detail(id),
      })
    },
  })
}

export function useMarkPurchaseOrderOrdered(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => markPurchaseOrderOrdered(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.lists() })
      void queryClient.invalidateQueries({
        queryKey: purchaseOrderKeys.detail(id),
      })
    },
  })
}

export function useCancelPurchaseOrder(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => cancelPurchaseOrder(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.lists() })
      void queryClient.invalidateQueries({
        queryKey: purchaseOrderKeys.detail(id),
      })
    },
  })
}

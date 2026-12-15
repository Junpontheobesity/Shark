import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { SupplierInput, SupplierUpdateInput } from '@/types/supplier'
import {
  createSupplier,
  getSupplier,
  getSuppliers,
  updateSupplier,
  type SupplierListParams,
} from './api'

export const supplierKeys = {
  all: ['suppliers'] as const,
  lists: () => ['suppliers', 'list'] as const,
  list: (params: SupplierListParams) =>
    ['suppliers', 'list', params] as const,
  details: () => ['suppliers', 'detail'] as const,
  detail: (id: number) => ['suppliers', 'detail', id] as const,
}

export function useSuppliers(params: SupplierListParams = {}) {
  return useQuery({
    queryKey: supplierKeys.list(params),
    queryFn: () => getSuppliers(params),
  })
}

export function useSupplier(id: number) {
  return useQuery({
    queryKey: supplierKeys.detail(id),
    queryFn: () => getSupplier(id),
  })
}

export function useCreateSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SupplierInput) => createSupplier(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: supplierKeys.lists() })
    },
  })
}

export function useUpdateSupplier(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SupplierUpdateInput) => updateSupplier(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: supplierKeys.lists() })
      void queryClient.invalidateQueries({
        queryKey: supplierKeys.detail(id),
      })
    },
  })
}

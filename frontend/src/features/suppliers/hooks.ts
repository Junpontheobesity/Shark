import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dashboardKeys, reportKeys, supplierKeys } from '@/lib/queryKeys'
import type { SupplierInput, SupplierUpdateInput } from './types'
import {
  createSupplier,
  getSupplier,
  getSuppliers,
  updateSupplier,
  type SupplierListParams,
} from './api'

export { supplierKeys }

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
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
      void queryClient.invalidateQueries({ queryKey: reportKeys.all })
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
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
      void queryClient.invalidateQueries({ queryKey: reportKeys.all })
    },
  })
}

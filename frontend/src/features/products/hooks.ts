import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { productKeys } from '@/lib/queryKeys'
import type {
  ProductInput,
  ProductUpdateInput,
} from './types'
import {
  createProduct,
  getProduct,
  getProducts,
  getProductSerials,
  searchProducts,
  updateProduct,
  type ProductListParams,
  type ProductSerialListParams,
} from './api'

export { productKeys }

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => getProducts(params),
  })
}

export function useProduct(id: number) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => getProduct(id),
    enabled: Number.isInteger(id) && id > 0,
  })
}

export function useCreateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProductInput) => createProduct(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

export function useUpdateProduct(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProductUpdateInput) => updateProduct(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
      void queryClient.invalidateQueries({
        queryKey: productKeys.detail(id),
      })
    },
  })
}

export function useProductSearch(search: string) {
  const normalizedSearch = search.trim()
  return useQuery({
    queryKey: productKeys.search(normalizedSearch),
    queryFn: () => searchProducts(normalizedSearch),
  })
}

export function useProductSerials(
  productId: number,
  params: ProductSerialListParams = {},
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: productKeys.serialList(productId, params),
    queryFn: () => getProductSerials(productId, params),
    enabled:
      (options?.enabled ?? true) && Number.isInteger(productId) && productId > 0,
  })
}

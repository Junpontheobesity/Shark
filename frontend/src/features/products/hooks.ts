import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ProductInput,
  ProductUpdateInput,
} from '@/types/product'
import {
  createProduct,
  getProduct,
  getProducts,
  searchProducts,
  updateProduct,
  type ProductListParams,
} from './api'

export const productKeys = {
  all: ['products'] as const,
  lists: () => ['products', 'list'] as const,
  list: (params: ProductListParams) =>
    ['products', 'list', params] as const,
  details: () => ['products', 'detail'] as const,
  detail: (id: number) => ['products', 'detail', id] as const,
  search: (search: string) => ['products', 'search', search] as const,
}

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

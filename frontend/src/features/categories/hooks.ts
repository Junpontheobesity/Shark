import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  categoryKeys,
  dashboardKeys,
  productKeys,
  reportKeys,
} from '@/lib/queryKeys'
import type { CategoryInput } from './types'
import {
  createCategory,
  getCategories,
  getCategory,
  updateCategory,
  type CategoryListParams,
} from './api'

export { categoryKeys }

export function useCategories(params: CategoryListParams = {}) {
  return useQuery({
    queryKey: categoryKeys.list(params),
    queryFn: () => getCategories(params),
  })
}

export function useCategory(id: number) {
  return useQuery({
    queryKey: categoryKeys.detail(id),
    queryFn: () => getCategory(id),
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CategoryInput) => createCategory(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoryKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
      void queryClient.invalidateQueries({ queryKey: reportKeys.all })
    },
  })
}

export function useUpdateCategory(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CategoryInput) => updateCategory(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoryKeys.lists() })
      void queryClient.invalidateQueries({
        queryKey: categoryKeys.detail(id),
      })
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
      void queryClient.invalidateQueries({ queryKey: reportKeys.all })
    },
  })
}

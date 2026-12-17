import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CategoryInput } from '@/types/category'
import {
  createCategory,
  getCategories,
  getCategory,
  updateCategory,
  type CategoryListParams,
} from './api'

export const categoryKeys = {
  all: ['categories'] as const,
  lists: () => ['categories', 'list'] as const,
  list: (params: CategoryListParams) =>
    ['categories', 'list', params] as const,
  details: () => ['categories', 'detail'] as const,
  detail: (id: number) => ['categories', 'detail', id] as const,
}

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
    },
  })
}

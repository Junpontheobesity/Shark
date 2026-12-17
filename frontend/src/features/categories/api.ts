import { apiClient } from '@/features/auth/api'
import type {
  Category,
  CategoryInput,
  CategoryPage,
} from '@/types/category'
import { buildCatalogFormData } from '@/features/catalogImage'

export interface CategoryListParams {
  page?: number
  page_size?: number
}

export async function getCategories(
  params: CategoryListParams = {},
): Promise<CategoryPage> {
  const query: Record<string, number> = {}
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size
  const response = await apiClient.get<CategoryPage>('/categories/', {
    params: query,
  })
  return response.data
}

export async function getCategory(id: number): Promise<Category> {
  const response = await apiClient.get<Category>(`/categories/${id}/`)
  return response.data
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const response = await apiClient.post<Category>(
    '/categories/',
    buildCatalogFormData(input),
  )
  return response.data
}

export async function updateCategory(
  id: number,
  input: CategoryInput,
): Promise<Category> {
  const response = await apiClient.patch<Category>(
    `/categories/${id}/`,
    buildCatalogFormData(input),
  )
  return response.data
}

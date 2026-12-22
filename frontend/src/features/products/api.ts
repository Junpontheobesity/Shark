import { apiClient } from '@/lib/apiClient'
import type {
  ProductDetail,
  ProductInput,
  ProductPage,
  ProductSerialPage,
  ProductSerialStatus,
  ProductUpdateInput,
} from './types'
import { buildCatalogFormData } from '@/features/catalogImage'

export interface ProductListParams {
  search?: string
  category?: number
  low_stock?: boolean
  out_of_stock?: boolean
  is_active?: boolean
  page?: number
  page_size?: number
}

export async function getProducts(
  params: ProductListParams = {},
): Promise<ProductPage> {
  const query: Record<string, string | number | boolean> = {}
  if (params.search?.trim()) query.search = params.search.trim()
  if (params.category !== undefined) query.category = params.category
  if (params.low_stock !== undefined) query.low_stock = params.low_stock
  if (params.out_of_stock !== undefined) {
    query.out_of_stock = params.out_of_stock
  }
  if (params.is_active !== undefined) query.is_active = params.is_active
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size

  const response = await apiClient.get<ProductPage>('/products/', {
    params: query,
  })
  return response.data
}

export async function getProduct(id: number): Promise<ProductDetail> {
  const response = await apiClient.get<ProductDetail>(`/products/${id}/`)
  return response.data
}

export async function createProduct(input: ProductInput): Promise<ProductDetail> {
  const response = await apiClient.post<ProductDetail>(
    '/products/',
    buildCatalogFormData(input),
  )
  return response.data
}

export async function updateProduct(
  id: number,
  input: ProductUpdateInput,
): Promise<ProductDetail> {
  const response = await apiClient.patch<ProductDetail>(
    `/products/${id}/`,
    buildCatalogFormData(input),
  )
  return response.data
}

export async function searchProducts(search: string): Promise<ProductPage> {
  return getProducts({ search })
}

export interface ProductSerialListParams {
  status?: ProductSerialStatus
  page?: number
  page_size?: number
}

export async function getProductSerials(
  productId: number,
  params: ProductSerialListParams = {},
): Promise<ProductSerialPage> {
  const query: Record<string, string | number> = {}
  if (params.status !== undefined) query.status = params.status
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size

  const response = await apiClient.get<ProductSerialPage>(
    `/products/${productId}/serials/`,
    { params: query },
  )
  return response.data
}

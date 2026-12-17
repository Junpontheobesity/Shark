import { apiClient } from '@/features/auth/api'
import type {
  Supplier,
  SupplierInput,
  SupplierPage,
  SupplierUpdateInput,
} from '@/types/supplier'
import { buildCatalogFormData } from '@/features/catalogImage'

export interface SupplierListParams {
  is_active?: boolean
  page?: number
  page_size?: number
}

export async function getSuppliers(
  params: SupplierListParams = {},
): Promise<SupplierPage> {
  const query: Record<string, number | boolean> = {}
  if (params.is_active !== undefined) query.is_active = params.is_active
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size
  const response = await apiClient.get<SupplierPage>('/suppliers/', {
    params: query,
  })
  return response.data
}

export async function getSupplier(id: number): Promise<Supplier> {
  const response = await apiClient.get<Supplier>(`/suppliers/${id}/`)
  return response.data
}

export async function createSupplier(
  input: SupplierInput,
): Promise<Supplier> {
  const response = await apiClient.post<Supplier>(
    '/suppliers/',
    buildCatalogFormData(input),
  )
  return response.data
}

export async function updateSupplier(
  id: number,
  input: SupplierUpdateInput,
): Promise<Supplier> {
  const response = await apiClient.patch<Supplier>(
    `/suppliers/${id}/`,
    buildCatalogFormData(input),
  )
  return response.data
}

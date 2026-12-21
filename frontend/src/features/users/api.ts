import { apiClient } from '@/features/auth/api'
import type {
  CreateUserInput,
  UpdateUserInput,
  User,
  UserPage,
} from './types'

export interface UserListParams {
  page?: number
  page_size?: number
}

export async function getUsers(
  params: UserListParams = {},
): Promise<UserPage> {
  const query: Record<string, number> = {}
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size
  const response = await apiClient.get<UserPage>('/users/', {
    params: query,
  })
  return response.data
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const response = await apiClient.post<User>('/users/', input)
  return response.data
}

export async function updateUser(
  id: number,
  input: UpdateUserInput,
): Promise<User> {
  const response = await apiClient.patch<User>(`/users/${id}/`, input)
  return response.data
}

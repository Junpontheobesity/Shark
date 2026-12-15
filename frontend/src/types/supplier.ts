export interface Supplier {
  id: number
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface SupplierPage {
  count: number
  next: string | null
  previous: string | null
  results: Supplier[]
}

export interface SupplierInput {
  name: string
  contact_person?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  is_active?: boolean
}

export type SupplierUpdateInput = Partial<SupplierInput>

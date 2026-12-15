export interface Category {
  id: number
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface CategoryPage {
  count: number
  next: string | null
  previous: string | null
  results: Category[]
}

export interface CategoryInput {
  name: string
  description?: string | null
}

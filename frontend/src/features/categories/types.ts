export interface Category {
  id: number
  name: string
  description: string | null
  created_at: string
  updated_at: string
  has_image: boolean
  image_name: string | null
  image_content_type: string | null
  image_url: string | null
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
  image?: File | null
  clear_image?: boolean
}

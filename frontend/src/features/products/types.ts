export interface Product {
  id: number
  sku: string
  name: string
  unit_cost: string
  quantity_on_hand: number
  is_active: boolean
  tracks_serial?: number
  has_image?: boolean
  image_name?: string | null
  image_content_type?: string | null
  image_url?: string | null
}

export type ProductStockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'

export interface ProductDetail extends Product {
  category: number
  category_name: string
  description: string | null
  selling_price: string
  reorder_level: number
  stock_status: ProductStockStatus
  tracks_serial: number
  created_at: string
  updated_at: string
}

export interface ProductPage {
  count: number
  next: string | null
  previous: string | null
  results: ProductDetail[]
}

export interface ProductInput {
  sku: string
  name: string
  category: number
  description?: string | null
  unit_cost: string
  selling_price: string
  reorder_level: number
  tracks_serial: number
  is_active: boolean
  image?: File | null
  clear_image?: boolean
}

export type ProductUpdateInput = Partial<ProductInput>

export type ProductSerialStatus = 'IN_STOCK' | 'OUT'

export interface ProductSerial {
  id: number
  serial_number: string
  status: ProductSerialStatus
  in_txn: number
  out_txn: number | null
  created_at: string
  updated_at: string
}

export interface ProductSerialPage {
  count: number
  next: string | null
  previous: string | null
  results: ProductSerial[]
}

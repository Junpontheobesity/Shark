export interface PaginatedReport<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface StockOnHandRow {
  product_id: number
  sku: string
  name: string
  category_id: number
  category_name: string
  quantity_on_hand: number
  unit_cost: string
  stock_value: string
  reorder_level: number
}

export interface LowStockRow {
  product_id: number
  sku: string
  name: string
  category_id: number
  category_name: string
  quantity_on_hand: number
  reorder_level: number
  shortfall: number
  on_order: number
}

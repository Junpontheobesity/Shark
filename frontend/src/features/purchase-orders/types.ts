export type PurchaseOrderStatus =
  | 'DRAFT'
  | 'ORDERED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'CANCELLED'

export interface PurchaseOrderLine {
  id: number
  product: number
  quantity_ordered: number
  quantity_received: number
  unit_cost: string
}

export interface PurchaseOrder {
  id: number
  po_number: string
  supplier: number
  supplier_name: string
  status: PurchaseOrderStatus
  order_date: string | null
  expected_date: string | null
  notes: string | null
  created_by: number
  line_count: number
  outstanding_quantity: number
  total_cost: string
  lines: PurchaseOrderLine[]
  created_at: string
  updated_at: string
}

export interface PurchaseOrderPage {
  count: number
  next: string | null
  previous: string | null
  results: PurchaseOrder[]
}

export interface PurchaseOrderLineInput {
  product: number
  quantity_ordered: number
  unit_cost: string
}

export interface PurchaseOrderInput {
  supplier: number
  order_date?: string | null
  expected_date?: string | null
  notes?: string | null
  lines: PurchaseOrderLineInput[]
}

export type PurchaseOrderUpdateInput = Partial<PurchaseOrderInput>

export interface PurchaseOrderListParams {
  page?: number
  page_size?: number
  status?: PurchaseOrderStatus
  supplier?: number
}

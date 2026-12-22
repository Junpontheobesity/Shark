export type StockDocumentType = 'RECEIPT' | 'ISSUE' | 'ADJUSTMENT'

export interface StockDocument {
  id: number
  doc_number: string
  doc_type: StockDocumentType
  po: number | null
  reason_code: string | null
  note: string | null
  created_by: number
  created_by_name: string
  created_at: string
}

export interface StockTransaction {
  id: number
  doc: number
  doc_type: StockDocumentType
  created_by_name: string
  product: number
  product_sku: string
  product_name: string
  quantity_change: number
  balance_after: number
  unit_cost: string
  po_item: number | null
  created_at: string
}

export interface StockDocumentDetail extends StockDocument {
  transactions: StockTransaction[]
}

export interface StockDocumentPage {
  count: number
  next: string | null
  previous: string | null
  results: StockDocument[]
}

export interface StockTransactionPage {
  count: number
  next: string | null
  previous: string | null
  results: StockTransaction[]
}

export interface ReceiptLineInput {
  po_item: number
  quantity: number
  serials?: string[]
}

export interface ReceiptInput {
  po: number
  request_key: string
  lines: ReceiptLineInput[]
}

export interface IssueLineInput {
  product: number
  quantity: number
  serials?: string[]
}

export interface IssueInput {
  request_key: string
  reason_code: 'SALE' | 'DAMAGED_LOST' | 'RETURN_TO_SUPPLIER' | 'INTERNAL_USE'
  lines: IssueLineInput[]
}

export interface AdjustmentLineInput {
  product: number
  counted_quantity: number
  serials?: string[]
}

export interface AdjustmentInput {
  request_key: string
  note: string
  lines: AdjustmentLineInput[]
}

export interface StockDocumentListParams {
  page?: number
  page_size?: number
  po?: number
  doc_type?: StockDocumentType
  product?: number
  type?: StockDocumentType
  date_from?: string
  date_to?: string
}

export interface StockTransactionListParams {
  page?: number
  page_size?: number
  product?: number
  type?: StockDocumentType
  date_from?: string
  date_to?: string
  user?: number
}

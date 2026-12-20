export type DashboardPeriod = 7 | 30 | 90

export interface DashboardSummary {
  period_days: DashboardPeriod
  stock_value: {
    cost: string
    retail: string
  }
  low_stock_count: number
  out_of_stock_count: number
  open_purchase_orders: {
    count: number
    outstanding_value: string
  }
  losses: {
    amount: string
  }
  alert_counts: {
    out_of_stock: number
    overdue_purchase_orders: number
  }
}

export interface DashboardMovementDayBucket {
  date: string
  units_in: number
  units_out: number
}

export interface DashboardMovementWeekBucket {
  week_start: string
  units_in: number
  units_out: number
}

export type DashboardMovement =
  | {
      period_days: 7 | 30
      bucket: 'day'
      buckets: DashboardMovementDayBucket[]
    }
  | {
      period_days: 90
      bucket: 'week'
      buckets: DashboardMovementWeekBucket[]
    }

export interface DashboardCategoryValue {
  category_id: number
  category_name: string
  value: string
}

export interface DashboardLowStockProduct {
  product_id: number
  sku: string
  name: string
  quantity_on_hand: number
  reorder_level: number
  shortfall: number
  on_order: number
}

export type DashboardPurchaseOrderStatus =
  | 'ORDERED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'CANCELLED'
  | 'DRAFT'

export interface DashboardOpenPurchaseOrder {
  id: number
  po_number: string
  status: DashboardPurchaseOrderStatus
  supplier_name: string
  expected_date: string | null
  is_overdue: boolean
  outstanding_quantity: number
  outstanding_value: string
}

export type DashboardDocumentType = 'RECEIPT' | 'ISSUE' | 'ADJUSTMENT'

export interface DashboardRecentActivity {
  id: number
  doc_number: string
  doc_type: DashboardDocumentType
  reason_code: string | null
  product_name: string | null
  units: number
  created_by: string
  created_at: string
}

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

import type { CategoryListParams } from '@/features/categories/api'
import type { DashboardPeriod } from '@/features/dashboard/types'
import type {
  ProductListParams,
  ProductSerialListParams,
} from '@/features/products/api'
import type { PurchaseOrderListParams } from '@/features/purchase-orders/types'
import type { ReportParams } from '@/features/reports/api'
import type {
  StockDocumentListParams,
  StockTransactionListParams,
} from '@/features/stock/types'
import type { SupplierListParams } from '@/features/suppliers/api'
import type { UserListParams } from '@/features/users/api'

export const categoryKeys = {
  all: ['categories'] as const,
  lists: () => ['categories', 'list'] as const,
  list: (params: CategoryListParams) =>
    ['categories', 'list', params] as const,
  details: () => ['categories', 'detail'] as const,
  detail: (id: number) => ['categories', 'detail', id] as const,
}

export const productKeys = {
  all: ['products'] as const,
  lists: () => ['products', 'list'] as const,
  list: (params: ProductListParams) =>
    ['products', 'list', params] as const,
  details: () => ['products', 'detail'] as const,
  detail: (id: number) => ['products', 'detail', id] as const,
  serials: (id: number) => ['products', 'detail', id, 'serials'] as const,
  serialList: (id: number, params: ProductSerialListParams) =>
    ['products', 'detail', id, 'serials', params] as const,
  search: (search: string) => ['products', 'search', search] as const,
}

export const supplierKeys = {
  all: ['suppliers'] as const,
  lists: () => ['suppliers', 'list'] as const,
  list: (params: SupplierListParams) =>
    ['suppliers', 'list', params] as const,
  details: () => ['suppliers', 'detail'] as const,
  detail: (id: number) => ['suppliers', 'detail', id] as const,
}

export const purchaseOrderKeys = {
  all: ['purchase-orders'] as const,
  lists: () => ['purchase-orders', 'list'] as const,
  list: (params: PurchaseOrderListParams) =>
    ['purchase-orders', 'list', params] as const,
  details: () => ['purchase-orders', 'detail'] as const,
  detail: (id: number) => ['purchase-orders', 'detail', id] as const,
}

export const stockKeys = {
  all: ['stock'] as const,
  documents: () => ['stock', 'documents'] as const,
  documentList: (params: StockDocumentListParams) =>
    ['stock', 'documents', 'list', params] as const,
  documentDetail: () => ['stock', 'documents', 'detail'] as const,
  document: (id: number) =>
    ['stock', 'documents', 'detail', id] as const,
  transactions: () => ['stock', 'transactions'] as const,
  transactionList: (params: StockTransactionListParams) =>
    ['stock', 'transactions', 'list', params] as const,
}

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: (period: DashboardPeriod) =>
    ['dashboard', 'summary', period] as const,
  movement: (period: DashboardPeriod) =>
    ['dashboard', 'movement', period] as const,
  valueByCategory: () => ['dashboard', 'value-by-category'] as const,
  lowStock: () => ['dashboard', 'low-stock'] as const,
  openPurchaseOrders: () =>
    ['dashboard', 'open-purchase-orders'] as const,
  recentActivity: () => ['dashboard', 'recent-activity'] as const,
}

export const reportKeys = {
  all: ['reports'] as const,
  stockOnHand: (params: ReportParams) =>
    ['reports', 'stock-on-hand', params] as const,
  lowStock: (params: ReportParams) =>
    ['reports', 'low-stock', params] as const,
}

export const userKeys = {
  all: ['users'] as const,
  lists: () => ['users', 'list'] as const,
  list: (params: UserListParams) =>
    ['users', 'list', params] as const,
  details: () => ['users', 'detail'] as const,
  detail: (id: number) => ['users', 'detail', id] as const,
}

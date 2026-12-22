import { lazy } from 'react'

export const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((module) => ({
    default: module.LoginPage,
  })),
)

export const ProfilePage = lazy(() =>
  import('@/features/auth/pages/ProfilePage').then((module) => ({
    default: module.ProfilePage,
  })),
)

export const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
)

export const UsersPage = lazy(() =>
  import('@/features/users/pages/UsersPage').then((module) => ({
    default: module.UsersPage,
  })),
)

export const ProductsListPage = lazy(() =>
  import('@/features/products/pages/ProductsListPage').then((module) => ({
    default: module.ProductsListPage,
  })),
)

export const ProductDetailPage = lazy(() =>
  import('@/features/products/pages/ProductDetailPage').then((module) => ({
    default: module.ProductDetailPage,
  })),
)

export const ProductFormPage = lazy(() =>
  import('@/features/products/pages/ProductFormPage').then((module) => ({
    default: module.ProductFormPage,
  })),
)

export const CategoriesPage = lazy(() =>
  import('@/features/categories/pages/CategoriesPage').then((module) => ({
    default: module.CategoriesPage,
  })),
)

export const SuppliersPage = lazy(() =>
  import('@/features/suppliers/pages/SuppliersPage').then((module) => ({
    default: module.SuppliersPage,
  })),
)

export const PurchaseOrdersListPage = lazy(() =>
  import('@/features/purchase-orders/pages/PurchaseOrdersListPage').then((module) => ({
    default: module.PurchaseOrdersListPage,
  })),
)

export const PurchaseOrderDetailPage = lazy(() =>
  import('@/features/purchase-orders/pages/PurchaseOrderDetailPage').then((module) => ({
    default: module.PurchaseOrderDetailPage,
  })),
)

export const PurchaseOrderFormPage = lazy(() =>
  import('@/features/purchase-orders/pages/PurchaseOrderFormPage').then((module) => ({
    default: module.PurchaseOrderFormPage,
  })),
)

export const PurchaseOrderReceivePage = lazy(() =>
  import('@/features/purchase-orders/pages/PurchaseOrderReceivePage').then((module) => ({
    default: module.PurchaseOrderReceivePage,
  })),
)

export const IssueStockPage = lazy(() =>
  import('@/features/stock/pages/IssueStockPage').then((module) => ({
    default: module.IssueStockPage,
  })),
)

export const AdjustStockPage = lazy(() =>
  import('@/features/stock/pages/AdjustStockPage').then((module) => ({
    default: module.AdjustStockPage,
  })),
)

export const StockHistoryPage = lazy(() =>
  import('@/features/stock/pages/StockHistoryPage').then((module) => ({
    default: module.StockHistoryPage,
  })),
)

export const StockDocumentDetailPage = lazy(() =>
  import('@/features/stock/pages/StockDocumentDetailPage').then((module) => ({
    default: module.StockDocumentDetailPage,
  })),
)

export const ReportsPage = lazy(() =>
  import('@/features/reports/pages/ReportsPage').then((module) => ({
    default: module.ReportsPage,
  })),
)

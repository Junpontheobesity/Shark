import { type RouteObject } from 'react-router-dom'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { AuthLayout } from '@/layouts/AuthLayout'
import { AppLayout } from '@/layouts/AppLayout'
import { UsersPage } from '@/features/users/pages/UsersPage'
import { ProductsListPage } from '@/features/products/pages/ProductsListPage'
import { ProductDetailPage } from '@/features/products/pages/ProductDetailPage'
import { ProductFormPage } from '@/features/products/pages/ProductFormPage'
import { CategoriesPage } from '@/features/categories/pages/CategoriesPage'
import { SuppliersPage } from '@/features/suppliers/pages/SuppliersPage'
import { PurchaseOrdersListPage } from '@/features/purchase-orders/pages/PurchaseOrdersListPage'
import { PurchaseOrderDetailPage } from '@/features/purchase-orders/pages/PurchaseOrderDetailPage'
import { PurchaseOrderFormPage } from '@/features/purchase-orders/pages/PurchaseOrderFormPage'
import { PurchaseOrderReceivePage } from '@/features/purchase-orders/pages/PurchaseOrderReceivePage'
import { IssueStockPage } from '@/features/stock/pages/IssueStockPage'
import { StockHistoryPage } from '@/features/stock/pages/StockHistoryPage'
import { StockDocumentDetailPage } from '@/features/stock/pages/StockDocumentDetailPage'
import { ReportsPage } from '@/features/reports/pages/ReportsPage'
import { AdminRoute, ProtectedRoute, RootRedirect } from './routeGuards'

export const appRoutes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      {
        path: '/login',
        element: <LoginPage />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: '/dashboard',
            element: <DashboardPage />,
          },
          {
            path: '/products',
            element: <ProductsListPage />,
          },
          {
            path: '/products/:id',
            element: <ProductDetailPage />,
          },
          {
            path: '/products/new',
            element: (
              <AdminRoute>
                <ProductFormPage />
              </AdminRoute>
            ),
          },
          {
            path: '/products/:id/edit',
            element: (
              <AdminRoute>
                <ProductFormPage />
              </AdminRoute>
            ),
          },
          {
            path: '/categories',
            element: <CategoriesPage />,
          },
          {
            path: '/suppliers',
            element: <SuppliersPage />,
          },
          {
            path: '/purchase-orders',
            element: <PurchaseOrdersListPage />,
          },
          {
            path: '/purchase-orders/new',
            element: (
              <AdminRoute>
                <PurchaseOrderFormPage />
              </AdminRoute>
            ),
          },
          {
            path: '/purchase-orders/:id/edit',
            element: (
              <AdminRoute>
                <PurchaseOrderFormPage />
              </AdminRoute>
            ),
          },
          {
            path: '/purchase-orders/:id/receive',
            element: <PurchaseOrderReceivePage />,
          },
          {
            path: '/purchase-orders/:id',
            element: <PurchaseOrderDetailPage />,
          },
          {
            path: '/stock/issue',
            element: <IssueStockPage />,
          },
          {
            path: '/stock/history',
            element: <StockHistoryPage />,
          },
          {
            path: '/stock/documents/:id',
            element: <StockDocumentDetailPage />,
          },
          {
            path: '/reports',
            element: <ReportsPage />,
          },
          {
            path: '/users',
            element: (
              <AdminRoute>
                <UsersPage />
              </AdminRoute>
            ),
          },
        ],
      },
    ],
  },
  {
    path: '/',
    element: <RootRedirect />,
  },
]

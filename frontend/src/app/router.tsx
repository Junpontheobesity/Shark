import { type RouteObject } from 'react-router-dom'
import { AuthLayout } from '@/layouts/AuthLayout'
import { AppLayout } from '@/layouts/AppLayout'
import { LazyRoute } from '@/components/shared/LazyRoute'
import {
  AdminRoute,
  GuestRoute,
  ProtectedRoute,
  RootRedirect,
} from './routeGuards'
import { NotFoundPage } from './NotFoundPage'
import {
  AdjustStockPage,
  CategoriesPage,
  DashboardPage,
  IssueStockPage,
  LoginPage,
  ProductDetailPage,
  ProductFormPage,
  ProductsListPage,
  ProfilePage,
  PurchaseOrderDetailPage,
  PurchaseOrderFormPage,
  PurchaseOrderReceivePage,
  PurchaseOrdersListPage,
  ReportsPage,
  StockDocumentDetailPage,
  StockHistoryPage,
  SuppliersPage,
  UsersPage,
} from './lazyRoutes'

export const appRoutes: RouteObject[] = [
  {
    element: <GuestRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          {
            path: '/login',
            element: <LazyRoute component={LoginPage} />,
          },
        ],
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
            element: <LazyRoute component={DashboardPage} />,
          },
          {
            path: '/products',
            element: <LazyRoute component={ProductsListPage} />,
          },
          {
            path: '/products/:id',
            element: <LazyRoute component={ProductDetailPage} />,
          },
          {
            path: '/products/new',
            element: (
              <AdminRoute>
                <LazyRoute component={ProductFormPage} />
              </AdminRoute>
            ),
          },
          {
            path: '/products/:id/edit',
            element: (
              <AdminRoute>
                <LazyRoute component={ProductFormPage} />
              </AdminRoute>
            ),
          },
          {
            path: '/categories',
            element: <LazyRoute component={CategoriesPage} />,
          },
          {
            path: '/suppliers',
            element: <LazyRoute component={SuppliersPage} />,
          },
          {
            path: '/purchase-orders',
            element: <LazyRoute component={PurchaseOrdersListPage} />,
          },
          {
            path: '/purchase-orders/new',
            element: (
              <AdminRoute>
                <LazyRoute component={PurchaseOrderFormPage} />
              </AdminRoute>
            ),
          },
          {
            path: '/purchase-orders/:id/edit',
            element: (
              <AdminRoute>
                <LazyRoute component={PurchaseOrderFormPage} />
              </AdminRoute>
            ),
          },
          {
            path: '/purchase-orders/:id/receive',
            element: <LazyRoute component={PurchaseOrderReceivePage} />,
          },
          {
            path: '/purchase-orders/:id',
            element: <LazyRoute component={PurchaseOrderDetailPage} />,
          },
          {
            path: '/stock/issue',
            element: <LazyRoute component={IssueStockPage} />,
          },
          {
            path: '/stock/adjust',
            element: (
              <AdminRoute>
                <LazyRoute component={AdjustStockPage} />
              </AdminRoute>
            ),
          },
          {
            path: '/stock/history',
            element: <LazyRoute component={StockHistoryPage} />,
          },
          {
            path: '/stock/documents/:id',
            element: <LazyRoute component={StockDocumentDetailPage} />,
          },
          {
            path: '/reports',
            element: <LazyRoute component={ReportsPage} />,
          },
          {
            path: '/users',
            element: (
              <AdminRoute>
                <LazyRoute component={UsersPage} />
              </AdminRoute>
            ),
          },
          {
            path: '/profile',
            element: <LazyRoute component={ProfilePage} />,
          },
        ],
      },
    ],
  },
  {
    path: '/',
    element: <RootRedirect />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]

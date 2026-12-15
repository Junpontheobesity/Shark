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

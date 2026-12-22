import {
  ChartColumn,
  LayoutDashboard,
  Package,
  RotateCcw,
  ShoppingCart,
  SlidersHorizontal,
  Tags,
  Truck,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import type { AuthRole } from '@/features/auth/types'

export type NavigationGroupId =
  | 'overview'
  | 'inventory'
  | 'purchasing'
  | 'reports'
  | 'administration'

export interface NavigationItem {
  label: string
  to: string
  icon: LucideIcon
  group: NavigationGroupId
  roles?: readonly AuthRole[]
}

export interface NavigationGroup {
  id: NavigationGroupId
  label: 'Overview' | 'Inventory' | 'Purchasing' | 'Reports' | 'Administration'
  icon: LucideIcon
  roles?: readonly AuthRole[]
}

export const navigationGroups: readonly NavigationGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: Package,
  },
  {
    id: 'purchasing',
    label: 'Purchasing',
    icon: ShoppingCart,
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: ChartColumn,
  },
  {
    id: 'administration',
    label: 'Administration',
    icon: Users,
    roles: ['admin'],
  },
] as const

export const navigationItems: readonly NavigationItem[] = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    icon: LayoutDashboard,
    group: 'overview',
  },
  {
    label: 'Products',
    to: '/products',
    icon: Package,
    group: 'inventory',
  },
  {
    label: 'Categories',
    to: '/categories',
    icon: Tags,
    group: 'inventory',
  },
  {
    label: 'Suppliers',
    to: '/suppliers',
    icon: Truck,
    group: 'inventory',
  },
  {
    label: 'Stock history',
    to: '/stock/history',
    icon: Warehouse,
    group: 'inventory',
  },
  {
    label: 'Purchase orders',
    to: '/purchase-orders',
    icon: ShoppingCart,
    group: 'purchasing',
  },
  {
    label: 'Issue stock',
    to: '/stock/issue',
    icon: RotateCcw,
    group: 'purchasing',
  },
  {
    label: 'Adjust stock',
    to: '/stock/adjust',
    icon: SlidersHorizontal,
    group: 'inventory',
    roles: ['admin'],
  },
  {
    label: 'Reports',
    to: '/reports',
    icon: ChartColumn,
    group: 'reports',
  },
  {
    label: 'Users',
    to: '/users',
    icon: Users,
    group: 'administration',
    roles: ['admin'],
  },
] as const

function roleCanAccess(
  role: AuthRole | null,
  allowedRoles?: readonly AuthRole[],
): boolean {
  if (!allowedRoles) return true
  return role !== null && allowedRoles.includes(role)
}

export function getNavigationGroups(
  role: AuthRole | null,
): readonly NavigationGroup[] {
  return navigationGroups.filter((group) =>
    roleCanAccess(role, group.roles),
  )
}

export function getNavigationItems(
  role: AuthRole | null,
): readonly NavigationItem[] {
  return navigationItems.filter(
    (item) =>
      roleCanAccess(role, item.roles) &&
      roleCanAccess(
        role,
        navigationGroups.find((group) => group.id === item.group)?.roles,
      ),
  )
}

export function getNavigationGroupForPath(
  pathname: string,
): NavigationGroupId | null {
  const path =
    pathname === '/' ? '/' : `/${pathname.replace(/^\/+|\/+$/g, '')}`

  if (path === '/dashboard' || path === '/') return 'overview'
  if (
    path === '/categories' ||
    path === '/suppliers' ||
    path === '/stock/history' ||
    path === '/stock/adjust' ||
    path === '/products' ||
    path.startsWith('/products/') ||
    path.startsWith('/stock/documents/')
  ) {
    return 'inventory'
  }
  if (
    path === '/stock/issue' ||
    path === '/purchase-orders' ||
    path.startsWith('/purchase-orders/')
  ) {
    return 'purchasing'
  }
  if (path === '/reports') return 'reports'
  if (path === '/users') return 'administration'
  return null
}

export function getNavigationContext(
  pathname: string,
): { groupLabel: NavigationGroup['label']; itemLabel: NavigationItem['label'] } | null {
  const path =
    pathname === '/' ? '/' : `/${pathname.replace(/^\/+|\/+$/g, '')}`
  const groupId = getNavigationGroupForPath(path)
  if (!groupId) return null

  const itemPath =
    path === '/'
      ? '/dashboard'
      : path.startsWith('/stock/documents/')
        ? '/stock/history'
        : path
  const item = navigationItems.find(
    (candidate) =>
      candidate.group === groupId &&
      (itemPath === candidate.to || itemPath.startsWith(`${candidate.to}/`)),
  )
  const group = navigationGroups.find((candidate) => candidate.id === groupId)
  if (!item || !group) return null

  return { groupLabel: group.label, itemLabel: item.label }
}

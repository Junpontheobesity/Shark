import { describe, expect, it } from 'vitest'
import {
  getNavigationContext,
  getNavigationGroupForPath,
  getNavigationGroups,
  getNavigationItems,
} from './navigationConfig'

describe('navigation configuration', () => {
  it('returns the five navigation groups in order for admins', () => {
    expect(getNavigationGroups('admin').map((group) => group.id)).toEqual([
      'overview',
      'inventory',
      'operations',
      'insights',
      'admin',
    ])
  })

  it('returns a group and item label for the current route', () => {
    expect(getNavigationContext('/dashboard')).toEqual({
      groupLabel: 'Overview',
      itemLabel: 'Dashboard',
    })
  })

  it('uses the parent navigation item for nested routes', () => {
    expect(getNavigationContext('/purchase-orders/new')).toEqual({
      groupLabel: 'Operations',
      itemLabel: 'Purchase orders',
    })
    expect(getNavigationContext('/stock/documents/20')).toEqual({
      groupLabel: 'Operations',
      itemLabel: 'Stock history',
    })
    expect(getNavigationContext('/products-extra')).toBeNull()
  })

  it('returns no context for an unmapped route', () => {
    expect(getNavigationContext('/unknown')).toBeNull()
  })

  it('maps direct and nested routes to navigation groups', () => {
    expect(getNavigationGroupForPath('/dashboard')).toBe('overview')
    expect(getNavigationGroupForPath('/products')).toBe('inventory')
    expect(getNavigationGroupForPath('/products/12')).toBe('inventory')
    expect(getNavigationGroupForPath('/products/12/edit')).toBe('inventory')
    expect(getNavigationGroupForPath('/categories')).toBe('inventory')
    expect(getNavigationGroupForPath('/suppliers')).toBe('inventory')
    expect(getNavigationGroupForPath('/purchase-orders')).toBe('operations')
    expect(getNavigationGroupForPath('/purchase-orders/21')).toBe('operations')
    expect(getNavigationGroupForPath('/purchase-orders/21/receive')).toBe('operations')
    expect(getNavigationGroupForPath('/stock/issue')).toBe('operations')
    expect(getNavigationGroupForPath('/stock/adjust')).toBe('operations')
    expect(getNavigationGroupForPath('/stock/history')).toBe('operations')
    expect(getNavigationGroupForPath('/stock/documents/20')).toBe('operations')
    expect(getNavigationGroupForPath('/reports')).toBe('insights')
    expect(getNavigationGroupForPath('/users')).toBe('admin')
  })

  it('normalizes trailing slashes and unknown routes', () => {
    expect(getNavigationGroupForPath('/products/')).toBe('inventory')
    expect(getNavigationGroupForPath('/unknown')).toBeNull()
  })

  it('places Issue stock, Adjust stock, Stock history, and Purchase orders under operations', () => {
    expect(
      getNavigationItems('admin')
        .filter((item) => item.group === 'operations')
        .map((item) => item.to),
    ).toEqual([
      '/purchase-orders',
      '/stock/issue',
      '/stock/adjust',
      '/stock/history',
    ])
  })

  it('includes Users only for admins', () => {
    expect(
      getNavigationItems('admin').some((item) => item.to === '/users'),
    ).toBe(true)
    expect(
      getNavigationItems('storekeeper').some((item) => item.to === '/users'),
    ).toBe(false)
  })

  it('includes Admin group only for admins', () => {
    expect(
      getNavigationGroups('admin').some((group) => group.id === 'admin'),
    ).toBe(true)
    expect(
      getNavigationGroups('storekeeper').some((group) => group.id === 'admin'),
    ).toBe(false)
  })

  it('preserves existing route destinations', () => {
    expect(getNavigationItems('admin').map((item) => item.to)).toEqual([
      '/dashboard',
      '/products',
      '/categories',
      '/suppliers',
      '/purchase-orders',
      '/stock/issue',
      '/stock/adjust',
      '/stock/history',
      '/reports',
      '/users',
    ])
    expect(
      getNavigationItems('storekeeper').some((item) => item.to === '/stock/adjust'),
    ).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import {
  getNavigationGroupForPath,
  getNavigationGroups,
  getNavigationItems,
} from './navigationConfig'

describe('navigation configuration', () => {
  it('maps direct and nested routes to navigation groups', () => {
    expect(getNavigationGroupForPath('/dashboard')).toBe('overview')
    expect(getNavigationGroupForPath('/products')).toBe('inventory')
    expect(getNavigationGroupForPath('/products/12')).toBe('inventory')
    expect(getNavigationGroupForPath('/products/12/edit')).toBe('inventory')
    expect(getNavigationGroupForPath('/categories')).toBe('inventory')
    expect(getNavigationGroupForPath('/suppliers')).toBe('inventory')
    expect(getNavigationGroupForPath('/stock/history')).toBe('inventory')
    expect(getNavigationGroupForPath('/stock/documents/20')).toBe('inventory')
    expect(getNavigationGroupForPath('/purchase-orders')).toBe('purchasing')
    expect(getNavigationGroupForPath('/purchase-orders/21')).toBe('purchasing')
    expect(getNavigationGroupForPath('/purchase-orders/21/receive')).toBe('purchasing')
    expect(getNavigationGroupForPath('/stock/issue')).toBe('purchasing')
    expect(getNavigationGroupForPath('/reports')).toBe('reports')
    expect(getNavigationGroupForPath('/users')).toBe('administration')
  })

  it('normalizes trailing slashes and unknown routes', () => {
    expect(getNavigationGroupForPath('/products/')).toBe('inventory')
    expect(getNavigationGroupForPath('/unknown')).toBeNull()
  })

  it('includes Users only for admins', () => {
    expect(
      getNavigationItems('admin').some((item) => item.to === '/users'),
    ).toBe(true)
    expect(
      getNavigationItems('storekeeper').some((item) => item.to === '/users'),
    ).toBe(false)
  })

  it('includes Administration only for admins', () => {
    expect(
      getNavigationGroups('admin').some((group) => group.id === 'administration'),
    ).toBe(true)
    expect(
      getNavigationGroups('storekeeper').some(
        (group) => group.id === 'administration',
      ),
    ).toBe(false)
  })

  it('preserves existing route destinations', () => {
    expect(getNavigationItems('admin').map((item) => item.to)).toEqual([
      '/dashboard',
      '/products',
      '/categories',
      '/suppliers',
      '/stock/history',
      '/purchase-orders',
      '/stock/issue',
      '/reports',
      '/users',
    ])
  })
})

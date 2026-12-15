import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  role: 'admin' as 'admin' | 'storekeeper',
  purchaseOrders: {
    isLoading: false,
    error: null,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 21,
          po_number: 'PO-000021',
          supplier: 8,
          status: 'DRAFT',
          order_date: '2026-12-15',
          expected_date: '2026-12-22',
          notes: 'December restock',
          created_by: 3,
          lines: [
            {
              id: 41,
              product: 12,
              quantity_ordered: 5,
              quantity_received: 0,
              unit_cost: '299.99',
            },
          ],
          created_at: '2026-12-15T00:00:00Z',
          updated_at: '2026-12-15T00:00:00Z',
        },
      ],
    },
  },
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/purchase-orders/hooks', () => ({
  usePurchaseOrders: () => mocks.purchaseOrders,
}))

import { PurchaseOrdersListPage } from './PurchaseOrdersListPage'

describe('PurchaseOrdersListPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
  })

  it('shows purchase orders and an admin-only create action', () => {
    render(
      <MemoryRouter initialEntries={['/purchase-orders']}>
        <PurchaseOrdersListPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Purchase orders' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'PO-000021' })).toHaveAttribute(
      'href',
      '/purchase-orders/21',
    )
    expect(
      screen.getByRole('link', { name: 'New purchase order' }),
    ).toBeInTheDocument()
  })

  it('hides the create action from storekeepers', () => {
    mocks.role = 'storekeeper'
    render(
      <MemoryRouter initialEntries={['/purchase-orders']}>
        <PurchaseOrdersListPage />
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('link', { name: 'New purchase order' }),
    ).not.toBeInTheDocument()
  })
})

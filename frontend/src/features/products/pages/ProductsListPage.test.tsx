import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  role: 'admin' as 'admin' | 'storekeeper',
  products: {
    isLoading: false,
    error: null,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 12,
          sku: 'SPK-001',
          name: 'Bluetooth Speaker',
          category: 3,
          description: 'Portable speaker',
          unit_cost: '25.00',
          selling_price: '39.99',
          reorder_level: 5,
          quantity_on_hand: 3,
          tracks_serial: 0,
          is_active: true,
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

vi.mock('@/features/products/hooks', () => ({
  useProducts: () => mocks.products,
}))

vi.mock('@/features/categories/hooks', () => ({
  useCategories: () => ({
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [{ id: 3, name: 'Audio' }],
    },
  }),
}))

import { ProductsListPage } from './ProductsListPage'

describe('ProductsListPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
  })

  it('renders products and an admin-only add action', () => {
    render(
      <MemoryRouter initialEntries={['/products']}>
        <ProductsListPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Products' }),
    ).toBeInTheDocument()
    expect(screen.getByText('SPK-001')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Add product' }),
    ).toBeInTheDocument()
  })

  it('hides the add action from storekeepers', () => {
    mocks.role = 'storekeeper'
    render(
      <MemoryRouter initialEntries={['/products']}>
        <ProductsListPage />
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('link', { name: 'Add product' }),
    ).not.toBeInTheDocument()
  })
})

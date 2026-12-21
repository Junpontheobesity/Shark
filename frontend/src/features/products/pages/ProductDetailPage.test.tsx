import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  role: 'admin' as 'admin' | 'storekeeper',
  product: {
    isLoading: false,
    error: null,
    data: {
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
  },
  stockHistory: {
    isLoading: false,
    error: null,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 31,
          doc: 20,
          doc_type: 'ISSUE',
          product: 12,
          quantity_change: -2,
          balance_after: 3,
          unit_cost: '25.00',
          po_item: null,
          created_at: '2026-12-17T05:00:00Z',
        },
      ],
    },
  },
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/products/hooks', () => ({
  useProduct: () => mocks.product,
}))

vi.mock('@/features/stock/hooks', () => ({
  useStockTransactions: () => mocks.stockHistory,
}))

import { ProductDetailPage } from './ProductDetailPage'

describe('ProductDetailPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
  })

  it('shows product information, on-hand, stock history, and an admin edit action', () => {
    render(
      <MemoryRouter initialEntries={['/products/12']}>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Bluetooth Speaker' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('SPK-001').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByRole('link', { name: 'Back to products' }),
    ).toHaveAttribute('href', '/products')
    expect(
      screen.getByRole('link', { name: 'Edit product' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Quantity on hand')).toBeInTheDocument()
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByRole('heading', { name: 'Stock history' }),
    ).toBeInTheDocument()
    expect(screen.getByText('-2')).toBeInTheDocument()
  })

  it('hides the edit action from storekeepers', () => {
    mocks.role = 'storekeeper'
    render(
      <MemoryRouter initialEntries={['/products/12']}>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('link', { name: 'Edit product' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to products' }),
    ).toHaveAttribute('href', '/products')
  })
})

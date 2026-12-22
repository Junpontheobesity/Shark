import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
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
      category_name: 'Audio',
      description: 'Portable speaker',
      unit_cost: '25.00',
      selling_price: '39.99',
      reorder_level: 5,
      quantity_on_hand: 3,
      tracks_serial: 0,
      is_active: true,
      has_image: false,
      image_url: null as string | null,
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
  serials: {
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    data: {
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: 101,
          serial_number: 'SN-001',
          status: 'IN_STOCK' as const,
          in_txn: 11,
          out_txn: null,
          created_at: '2026-12-16T00:00:00Z',
          updated_at: '2026-12-16T00:00:00Z',
        },
        {
          id: 102,
          serial_number: 'SN-002',
          status: 'OUT' as const,
          in_txn: 11,
          out_txn: 20,
          created_at: '2026-12-16T00:00:00Z',
          updated_at: '2026-12-17T05:00:00Z',
        },
      ],
    },
  },
  serialParams: [] as Array<{
    productId: number
    params: { status?: 'IN_STOCK' | 'OUT'; page?: number; page_size?: number }
  }>,
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/products/hooks', () => ({
  useProduct: () => mocks.product,
  useProductSerials: (
    productId: number,
    params: { status?: 'IN_STOCK' | 'OUT'; page?: number; page_size?: number },
  ) => {
    mocks.serialParams.push({ productId, params })
    return mocks.serials
  },
}))

vi.mock('@/features/stock/hooks', () => ({
  useStockTransactions: () => mocks.stockHistory,
}))

import { ProductDetailPage } from './ProductDetailPage'

function LocationOutput() {
  const location = useLocation()
  return <output data-testid="location-search">{location.search}</output>
}

describe('ProductDetailPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
    mocks.product.data.tracks_serial = 0
    mocks.serials.data.count = 2
    mocks.serialParams.length = 0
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
    expect(screen.getByText('Audio')).toBeInTheDocument()
    expect(screen.getByText('Quantity on hand')).toBeInTheDocument()
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByRole('heading', { name: 'Stock history' }),
    ).toBeInTheDocument()
    expect(screen.getByText('-2')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Serials' })).not.toBeInTheDocument()
    expect(mocks.serialParams).toHaveLength(0)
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

  it('shows a paginated Serials tab with IN_STOCK and OUT filters for serialized products', async () => {
    mocks.product.data.tracks_serial = 1
    mocks.serials.data.count = 25
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/products/12']}>
        <Routes>
          <Route
            path="/products/:id"
            element={
              <>
                <ProductDetailPage />
                <LocationOutput />
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('tab', { name: 'Stock history' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await user.click(screen.getByRole('tab', { name: 'Serials' }))

    expect(screen.getByTestId('location-search')).toHaveTextContent('tab=serials')
    expect(screen.getByText('SN-001')).toBeInTheDocument()
    expect(screen.getByText('SN-002')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    expect(mocks.serialParams[mocks.serialParams.length - 1]).toEqual({
      productId: 12,
      params: { status: undefined, page: 1, page_size: 20 },
    })

    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByTestId('location-search')).toHaveTextContent('serial_page=2')
    expect(mocks.serialParams[mocks.serialParams.length - 1]).toEqual({
      productId: 12,
      params: { status: undefined, page: 2, page_size: 20 },
    })

    await user.click(screen.getByRole('button', { name: 'In Stock' }))
    expect(screen.getByTestId('location-search')).toHaveTextContent(
      'serial_status=IN_STOCK',
    )
    expect(screen.getByTestId('location-search')).not.toHaveTextContent(
      'serial_page=',
    )
    expect(mocks.serialParams[mocks.serialParams.length - 1]).toEqual({
      productId: 12,
      params: { status: 'IN_STOCK', page: 1, page_size: 20 },
    })

    await user.click(screen.getByRole('button', { name: 'Out' }))
    expect(mocks.serialParams[mocks.serialParams.length - 1]).toEqual({
      productId: 12,
      params: { status: 'OUT', page: 1, page_size: 20 },
    })

    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(mocks.serialParams[mocks.serialParams.length - 1]).toEqual({
      productId: 12,
      params: { status: undefined, page: 1, page_size: 20 },
    })
  })

  it('allows storekeepers to read the Serials tab while hiding Edit product', async () => {
    mocks.role = 'storekeeper'
    mocks.product.data.tracks_serial = 1
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/products/12?tab=serials']}>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('link', { name: 'Edit product' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Serials' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByText('SN-001')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Stock history' }))
    expect(screen.getByText('-2')).toBeInTheDocument()
  })
})

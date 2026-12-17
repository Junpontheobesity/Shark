import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
  updateMutate: vi.fn(),
  productParams: undefined as Record<string, unknown> | undefined,
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/products/hooks', () => ({
  useProducts: (params: Record<string, unknown>) => {
    mocks.productParams = params
    return mocks.products
  },
  useUpdateProduct: () => ({
    mutateAsync: mocks.updateMutate,
    isPending: false,
  }),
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
    mocks.products.data.results[0].is_active = true
    mocks.updateMutate.mockReset()
    mocks.productParams = undefined
  })

  it('binds low_stock=true in the URL to the products query', () => {
    render(
      <MemoryRouter initialEntries={['/products?low_stock=true']}>
        <ProductsListPage />
      </MemoryRouter>,
    )

    expect(mocks.productParams).toMatchObject({ low_stock: true })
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

  it('shows an edit action for each product row', () => {
    render(
      <MemoryRouter initialEntries={['/products']}>
        <ProductsListPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('link', { name: 'Edit Bluetooth Speaker' }),
    ).toHaveAttribute('href', '/products/12/edit')
  })

  it('deactivates an active product only after confirmation', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/products']}>
        <ProductsListPage />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', { name: 'Deactivate Bluetooth Speaker' }),
    )
    expect(
      screen.getByRole('heading', { name: 'Deactivate Bluetooth Speaker?' }),
    ).toBeInTheDocument()
    expect(mocks.updateMutate).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Deactivate' }))
    await waitFor(() => {
      expect(mocks.updateMutate).toHaveBeenCalledWith({ is_active: false })
    })
  })

  it('reactivates an inactive product after confirmation', async () => {
    mocks.products.data.results[0].is_active = false
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/products']}>
        <ProductsListPage />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', { name: 'Reactivate Bluetooth Speaker' }),
    )
    await user.click(screen.getByRole('button', { name: 'Reactivate' }))

    await waitFor(() => {
      expect(mocks.updateMutate).toHaveBeenCalledWith({ is_active: true })
    })
  })

  it('does not update product status when the confirmation is cancelled', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/products']}>
        <ProductsListPage />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', { name: 'Deactivate Bluetooth Speaker' }),
    )
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(mocks.updateMutate).not.toHaveBeenCalled()
  })

  it('hides all product mutation actions from storekeepers', () => {
    mocks.role = 'storekeeper'
    render(
      <MemoryRouter initialEntries={['/products']}>
        <ProductsListPage />
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('link', { name: 'Add product' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Edit Bluetooth Speaker' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Deactivate|Reactivate/ }),
    ).not.toBeInTheDocument()
  })
})

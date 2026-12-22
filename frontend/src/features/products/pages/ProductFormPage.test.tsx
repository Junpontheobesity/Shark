import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/apiClient'

const mocks = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  navigateCalls: [] as string[],
  productData: {
    id: 12,
    sku: 'SPK-001',
    name: 'Bluetooth Speaker',
    category: 3,
    description: 'Portable',
    unit_cost: '25.00',
    selling_price: '39.99',
    reorder_level: 5,
    quantity_on_hand: 3,
    tracks_serial: 0,
    is_active: true,
    created_at: '2026-12-15T00:00:00Z',
    updated_at: '2026-12-15T00:00:00Z',
  },
}))

vi.mock('@/features/products/hooks', () => ({
  useCreateProduct: () => ({
    mutateAsync: mocks.createMutate,
    isPending: false,
  }),
  useUpdateProduct: () => ({
    mutateAsync: mocks.updateMutate,
    isPending: false,
  }),
  useProduct: () => ({
    isLoading: false,
    error: null,
    data: mocks.productData,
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

import { ProductFormPage } from './ProductFormPage'

describe('ProductFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.createMutate.mockResolvedValue({ id: 12 })
  })

  it('creates a product without stock or timestamp fields', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/products/new']}>
        <Routes>
          <Route path="/products/new" element={<ProductFormPage />} />
          <Route path="/products/:id" element={<div>Product saved</div>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('SKU'), 'SPK-002')
    await user.type(screen.getByLabelText('Name'), 'USB Speaker')
    await user.type(screen.getByLabelText('Description'), 'Desktop speaker')
    await user.type(screen.getByLabelText('Unit cost'), '30')
    await user.type(screen.getByLabelText('Selling price'), '45')
    await user.type(screen.getByLabelText('Reorder level'), '6')

    await user.click(screen.getByRole('button', { name: 'Create product' }))

    await waitFor(() => expect(mocks.createMutate).toHaveBeenCalled())
    const payload = mocks.createMutate.mock.calls[0][0]
    expect(payload).not.toHaveProperty('quantity_on_hand')
    expect(payload).not.toHaveProperty('created_at')
    expect(payload).not.toHaveProperty('updated_at')
  })

  it('submits serial tracking as 1 or 0', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/products/new']}>
        <Routes>
          <Route path="/products/new" element={<ProductFormPage />} />
          <Route path="/products/:id" element={<div>Product saved</div>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('SKU'), 'SER-001')
    await user.type(screen.getByLabelText('Name'), 'Serial Device')
    await user.type(screen.getByLabelText('Unit cost'), '20')
    await user.type(screen.getByLabelText('Selling price'), '30')
    await user.click(screen.getByLabelText('Track serial numbers'))
    await user.click(screen.getByRole('button', { name: 'Create product' }))

    await waitFor(() => expect(mocks.createMutate).toHaveBeenCalled())
    expect(mocks.createMutate.mock.calls[0][0].tracks_serial).toBe(1)
  })

  it('renders edit mode without editable stock fields', () => {
    render(
      <MemoryRouter initialEntries={['/products/12/edit']}>
        <Routes>
          <Route path="/products/:id/edit" element={<ProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Edit product' }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Quantity on hand')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Created at')).not.toBeInTheDocument()
  })

  it('shows backend field errors beside the matching field', async () => {
    mocks.createMutate.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'The submitted data is invalid.',
        details: { sku: ['A product with this SKU already exists.'] },
      }),
    )
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/products/new']}>
        <Routes>
          <Route path="/products/new" element={<ProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('SKU'), 'SPK-002')
    await user.type(screen.getByLabelText('Name'), 'USB Speaker')
    await user.type(screen.getByLabelText('Unit cost'), '30')
    await user.type(screen.getByLabelText('Selling price'), '45')
    await user.click(screen.getByRole('button', { name: 'Create product' }))

    expect(
      await screen.findByText('A product with this SKU already exists.'),
    ).toBeInTheDocument()
  })
})

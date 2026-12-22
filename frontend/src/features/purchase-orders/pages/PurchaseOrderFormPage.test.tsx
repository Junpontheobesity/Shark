import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/apiClient'

const mocks = vi.hoisted(() => ({
  poStatus: 'DRAFT' as
    | 'DRAFT'
    | 'ORDERED'
    | 'PARTIALLY_RECEIVED'
    | 'RECEIVED'
    | 'CANCELLED',
  poError: null as Error | null,
  supplierError: null as Error | null,
  supplierLoading: false,
  supplierEmpty: false,
  supplierRefetch: vi.fn(),
  createPending: false,
  updatePending: false,
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  po: null as null | Record<string, unknown>,
}))

vi.mock('@/features/suppliers/hooks', () => ({
  useSuppliers: () => ({
    isLoading: mocks.supplierLoading,
    error: mocks.supplierError,
    refetch: mocks.supplierRefetch,
    data: mocks.supplierError || mocks.supplierLoading
      ? undefined
      : {
      count: 1,
      next: null,
      previous: null,
      results: mocks.supplierEmpty
        ? []
        : [
        {
          id: 8,
          name: 'SHARK Vendor',
          contact_person: null,
          phone: null,
          email: null,
          address: null,
          is_active: true,
          created_at: '2026-12-15T00:00:00Z',
          updated_at: '2026-12-15T00:00:00Z',
        },
      ],
      },
  }),
}))

vi.mock('@/features/products/hooks', () => ({
  useProductSearch: () => ({
    isLoading: false,
    error: null,
    data: {
      results: [
        {
          id: 12,
          sku: 'SPK-001',
          name: 'Bluetooth Speaker',
          unit_cost: '25.00',
          quantity_on_hand: 3,
          is_active: true,
        },
      ],
    },
  }),
}))

vi.mock('@/features/purchase-orders/hooks', () => ({
  usePurchaseOrder: () => ({
    isLoading: false,
    error: mocks.poError,
    data: mocks.po,
  }),
  useCreatePurchaseOrder: () => ({
    mutateAsync: mocks.createMutate,
    isPending: mocks.createPending,
  }),
  useUpdatePurchaseOrder: () => ({
    mutateAsync: mocks.updateMutate,
    isPending: mocks.updatePending,
  }),
}))

vi.mock('@/components/shared/LineItemsEditor', () => ({
  LineItemsEditor: ({
    value,
    onChange,
    fieldErrors,
    disabled,
  }: {
    value: Array<{
      key: string
      product: { id: number } | null
      quantity: number
      unitCost?: string
    }>
    onChange: (value: unknown[]) => void
    fieldErrors?: Record<
      number,
      Partial<Record<'product' | 'quantity' | 'unitCost', string>>
    >
    disabled?: boolean
  }) => (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          onChange(
            value.map((item) =>
              item.product
                ? item
                : {
                    ...item,
                    product: {
                      id: 12,
                      sku: 'SPK-001',
                      name: 'Bluetooth Speaker',
                      unit_cost: '25.00',
                      quantity_on_hand: 3,
                      is_active: true,
                    },
                    unitCost: '25.00',
                  },
            ),
          )
        }
      >
        Choose mock product
      </button>
      {Object.entries(fieldErrors ?? {}).map(([index, errors]) => (
        <div key={index}>
          {errors.product && <p role="alert">{errors.product}</p>}
          {errors.quantity && <p role="alert">{errors.quantity}</p>}
          {errors.unitCost && <p role="alert">{errors.unitCost}</p>}
        </div>
      ))}
    </>
  ),
}))

import { PurchaseOrderFormPage } from './PurchaseOrderFormPage'

describe('PurchaseOrderFormPage', () => {
  beforeEach(() => {
    mocks.poStatus = 'DRAFT'
    mocks.poError = null
    mocks.supplierError = null
    mocks.supplierLoading = false
    mocks.supplierEmpty = false
    mocks.supplierRefetch.mockReset()
    mocks.createPending = false
    mocks.updatePending = false
    mocks.createMutate.mockReset()
    mocks.updateMutate.mockReset()
    mocks.po = {
      id: 21,
      po_number: 'PO-000021',
      supplier: 8,
      supplier_name: 'SHARK Vendor',
      status: mocks.poStatus,
      order_date: '2026-12-15',
      expected_date: '2026-12-22',
      notes: 'December restock',
      created_by: 3,
      line_count: 1,
      outstanding_quantity: 5,
      total_cost: '1499.95',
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
    }
  })

  it('creates a draft purchase order with a supplier and line', async () => {
    mocks.createMutate.mockResolvedValue({
      id: 21,
      po_number: 'PO-000021',
      status: 'DRAFT',
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/purchase-orders/new']}>
        <Routes>
          <Route
            path="/purchase-orders/new"
            element={<PurchaseOrderFormPage />}
          />
          <Route
            path="/purchase-orders/:id"
            element={<div>Purchase order detail</div>}
          />
        </Routes>
      </MemoryRouter>,
    )

    await user.selectOptions(screen.getByLabelText('Supplier'), '8')
    await user.click(screen.getByRole('button', { name: 'Choose mock product' }))
    await user.click(screen.getByRole('button', { name: 'Create purchase order' }))

    expect(mocks.createMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        supplier: 8,
        lines: [
          expect.objectContaining({
            product: 12,
            quantity_ordered: 1,
            unit_cost: '25.00',
          }),
        ],
      }),
    )
    expect(await screen.findByText('Purchase order detail')).toBeInTheDocument()
  })

  it('focuses a linked error summary and keeps line errors visible', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/purchase-orders/new']}>
        <Routes>
          <Route
            path="/purchase-orders/new"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Create purchase order' }))

    const summary = await screen.findByRole('alert', {
      name: 'Purchase order errors',
    })
    await waitFor(() => expect(summary).toHaveFocus())
    expect(
      within(summary).getByRole('link', {
        name: 'Supplier: Select a supplier',
      }),
    ).toHaveAttribute('href', '#supplier')
    expect(screen.getByLabelText('Supplier')).toHaveAttribute(
      'aria-describedby',
      'supplier-error',
    )
    expect(screen.getByLabelText('Supplier')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(
      within(summary).getByRole('link', {
        name: 'Line 1 product: Select a product',
      }),
    ).toHaveAttribute('href', '#line-item-1-product')
    expect(
      within(summary).getByRole('link', {
        name: 'Line 1 unit cost: Unit cost cannot be negative',
      }),
    ).toHaveAttribute('href', '#line-item-1-unit-cost')
    expect(screen.getAllByRole('alert')).toHaveLength(4)

    await user.selectOptions(screen.getByLabelText('Supplier'), '8')
    await user.click(screen.getByRole('button', { name: 'Choose mock product' }))

    await waitFor(() =>
      expect(
        screen.queryByRole('alert', { name: 'Purchase order errors' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('associates the expected-date validation error with its input', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/purchase-orders/new']}>
        <Routes>
          <Route
            path="/purchase-orders/new"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    await user.selectOptions(screen.getByLabelText('Supplier'), '8')
    await user.click(screen.getByRole('button', { name: 'Choose mock product' }))
    fireEvent.change(screen.getByLabelText('Order date'), {
      target: { value: '2026-12-22' },
    })
    fireEvent.change(screen.getByLabelText('Expected date'), {
      target: { value: '2026-12-21' },
    })
    await user.click(screen.getByRole('button', { name: 'Create purchase order' }))

    const summary = await screen.findByRole('alert', {
      name: 'Purchase order errors',
    })
    expect(
      within(summary).getByRole('link', {
        name: 'Expected date: Expected date cannot be before order date',
      }),
    ).toHaveAttribute('href', '#expected-date')
    expect(screen.getByLabelText('Expected date')).toHaveAttribute(
      'aria-describedby',
      'expected-date-error',
    )
    expect(screen.getByLabelText('Expected date')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('shows supplier loading, empty, and retryable error states', async () => {
    mocks.supplierLoading = true
    const { rerender } = render(
      <MemoryRouter initialEntries={['/purchase-orders/new']}>
        <Routes>
          <Route
            path="/purchase-orders/new"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Loading suppliers')
    expect(screen.getByLabelText('Supplier')).toBeDisabled()

    mocks.supplierLoading = false
    mocks.supplierEmpty = true
    rerender(
      <MemoryRouter initialEntries={['/purchase-orders/new']}>
        <Routes>
          <Route
            path="/purchase-orders/new"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'No active suppliers are available',
    )
    expect(screen.getByLabelText('Supplier')).toBeDisabled()

    mocks.supplierEmpty = false
    mocks.supplierError = new Error('Supplier request failed')
    rerender(
      <MemoryRouter initialEntries={['/purchase-orders/new']}>
        <Routes>
          <Route
            path="/purchase-orders/new"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Active suppliers could not be loaded',
    )
    expect(screen.getByLabelText('Supplier')).toBeDisabled()
    await userEvent.setup().click(
      screen.getByRole('button', { name: 'Retry suppliers' }),
    )
    expect(mocks.supplierRefetch).toHaveBeenCalledOnce()
  })

  it('disables all purchase-order fields and line-item actions while pending', () => {
    mocks.createPending = true
    render(
      <MemoryRouter initialEntries={['/purchase-orders/new']}>
        <Routes>
          <Route
            path="/purchase-orders/new"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByLabelText('Supplier')).toBeDisabled()
    expect(screen.getByLabelText('Order date')).toBeDisabled()
    expect(screen.getByLabelText('Expected date')).toBeDisabled()
    expect(screen.getByLabelText('Notes')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Choose mock product' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Creating purchase order...' }),
    ).toBeDisabled()
  })

  it('displays mapped API field errors in the error summary', async () => {
    mocks.createMutate.mockRejectedValueOnce(
      new ApiError({
        code: 'validation_error',
        message: 'Purchase order validation failed.',
        details: { supplier: ['Supplier is inactive.'] },
      }),
    )
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/purchase-orders/new']}>
        <Routes>
          <Route
            path="/purchase-orders/new"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    await user.selectOptions(screen.getByLabelText('Supplier'), '8')
    await user.click(screen.getByRole('button', { name: 'Choose mock product' }))
    await user.click(screen.getByRole('button', { name: 'Create purchase order' }))

    const summary = await screen.findByRole('alert', {
      name: 'Purchase order errors',
    })
    expect(summary).toHaveTextContent('Supplier: Supplier is inactive.')
  })

  it('updates only a draft PO and navigates to its detail page', async () => {
    mocks.updateMutate.mockResolvedValue({
      id: 21,
      po_number: 'PO-000021',
      status: 'DRAFT',
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/purchase-orders/21/edit']}>
        <Routes>
          <Route
            path="/purchase-orders/:id/edit"
            element={<PurchaseOrderFormPage />}
          />
          <Route
            path="/purchase-orders/:id"
            element={<div>Purchase order detail</div>}
          />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(mocks.updateMutate).toHaveBeenCalledWith({
      supplier: 8,
      order_date: '2026-12-15',
      expected_date: '2026-12-22',
      notes: 'December restock',
      lines: [
        {
          product: 12,
          quantity_ordered: 5,
          unit_cost: '299.99',
        },
      ],
    })
    expect(await screen.findByText('Purchase order detail')).toBeInTheDocument()
  })

  it('shows a read-only guard for a non-DRAFT edit route', () => {
    mocks.poStatus = 'ORDERED'
    mocks.po = { ...mocks.po, status: 'ORDERED' }
    render(
      <MemoryRouter initialEntries={['/purchase-orders/21/edit']}>
        <Routes>
          <Route
            path="/purchase-orders/:id/edit"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Only DRAFT purchase orders can be edited')
  })

  it('blocks edit form rendering when the PO failed to load', () => {
    mocks.poError = new Error('Failed to load')
    render(
      <MemoryRouter initialEntries={['/purchase-orders/21/edit']}>
        <Routes>
          <Route
            path="/purchase-orders/:id/edit"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('The purchase order could not be loaded')
  })

  it('rejects invalid edit IDs instead of creating a PO', () => {
    render(
      <MemoryRouter initialEntries={['/purchase-orders/abc/edit']}>
        <Routes>
          <Route
            path="/purchase-orders/:id/edit"
            element={<PurchaseOrderFormPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Invalid purchase order ID')
  })
})

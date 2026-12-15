import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  poStatus: 'DRAFT' as
    | 'DRAFT'
    | 'ORDERED'
    | 'PARTIALLY_RECEIVED'
    | 'RECEIVED'
    | 'CANCELLED',
  poError: null as Error | null,
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  po: null as null | Record<string, unknown>,
}))

vi.mock('@/features/suppliers/hooks', () => ({
  useSuppliers: () => ({
    isLoading: false,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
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
    isPending: false,
  }),
  useUpdatePurchaseOrder: () => ({
    mutateAsync: mocks.updateMutate,
    isPending: false,
  }),
}))

vi.mock('@/components/LineItemsEditor', () => ({
  LineItemsEditor: ({
    value,
    onChange,
  }: {
    value: Array<{
      key: string
      product: { id: number } | null
      quantity: number
      unitCost?: string
    }>
    onChange: (value: unknown[]) => void
  }) => (
    <button
      type="button"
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
  ),
}))

import { PurchaseOrderFormPage } from './PurchaseOrderFormPage'

describe('PurchaseOrderFormPage', () => {
  beforeEach(() => {
    mocks.poStatus = 'DRAFT'
    mocks.poError = null
    mocks.po = {
      id: 21,
      po_number: 'PO-000021',
      supplier: 8,
      status: mocks.poStatus,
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

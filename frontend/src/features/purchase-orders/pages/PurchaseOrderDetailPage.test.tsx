import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  role: 'admin' as 'admin' | 'storekeeper',
  markPending: false,
  cancelPending: false,
  poStatus: 'DRAFT' as
    | 'DRAFT'
    | 'ORDERED'
    | 'PARTIALLY_RECEIVED'
    | 'RECEIVED'
    | 'CANCELLED',
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/purchase-orders/hooks', () => ({
  usePurchaseOrder: () => ({
    isLoading: false,
    error: null,
    data: {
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
    },
  }),
  useMarkPurchaseOrderOrdered: () => ({
    mutateAsync: vi.fn(),
    isPending: mocks.markPending,
  }),
  useCancelPurchaseOrder: () => ({
    mutateAsync: vi.fn(),
    isPending: mocks.cancelPending,
  }),
}))

import { PurchaseOrderDetailPage } from './PurchaseOrderDetailPage'

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/purchase-orders/21']}>
      <Routes>
        <Route
          path="/purchase-orders/:id"
          element={<PurchaseOrderDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PurchaseOrderDetailPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
    mocks.poStatus = 'DRAFT'
    mocks.markPending = false
    mocks.cancelPending = false
  })

  it('shows DRAFT lifecycle controls to admins and no receive control', () => {
    renderDetail()

    expect(
      screen.getByRole('heading', { name: 'PO-000021' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Edit purchase order' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Mark ordered' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Cancel purchase order' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /receive/i }),
    ).not.toBeInTheDocument()
  })

  it('hides all mutation controls from storekeepers', () => {
    mocks.role = 'storekeeper'
    renderDetail()

    expect(
      screen.queryByRole('link', { name: 'Edit purchase order' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Mark ordered' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Cancel purchase order' }),
    ).not.toBeInTheDocument()
  })

  it('does not offer edit or mark ordered after the PO is ordered', () => {
    mocks.poStatus = 'ORDERED'
    renderDetail()

    expect(
      screen.queryByRole('link', { name: 'Edit purchase order' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Mark ordered' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Cancel purchase order' }),
    ).toBeInTheDocument()
  })

  it('disables mark-ordered confirmation while the action is pending', async () => {
    mocks.markPending = true
    const user = userEvent.setup()
    renderDetail()

    await user.click(screen.getByRole('button', { name: 'Mark ordered' }))
    const markButtons = screen.getAllByRole('button', { name: 'Mark ordered' })
    expect(markButtons.some((button) => button.hasAttribute('disabled'))).toBe(
      true,
    )
  })
})

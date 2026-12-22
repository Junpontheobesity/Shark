import { render, screen, within } from '@testing-library/react'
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
  quantityReceived: 0,
  receiptCount: 1,
  receiptLoading: false,
  receiptError: false,
  receiptParams: [] as Array<{
    page: number
    page_size: number
    po: number
    doc_type: string
  }>,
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
      supplier_name: 'SHARK Vendor',
      status: mocks.poStatus,
      order_date: '2026-12-15',
      expected_date: '2026-12-22',
      notes: 'December restock',
      created_by: 3,
      line_count: 1,
      outstanding_quantity:
        mocks.poStatus === 'CANCELLED' ? 0 : 5 - mocks.quantityReceived,
      total_cost: '1499.95',
      lines: [
        {
          id: 41,
          product: 12,
          quantity_ordered: 5,
          quantity_received: mocks.quantityReceived,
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

vi.mock('@/features/stock/hooks', () => ({
  useReceiveStock: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useStockDocuments: (params: {
    page: number
    page_size: number
    po: number
    doc_type: string
  }) => {
    mocks.receiptParams.push(params)
    const pageCount = Math.max(1, Math.ceil(mocks.receiptCount / params.page_size))
    return {
      isLoading: mocks.receiptLoading,
      error: mocks.receiptError ? new Error('Receipt request failed.') : null,
      refetch: vi.fn(),
      data: {
        count: mocks.receiptCount,
        next: params.page < pageCount ? `?page=${params.page + 1}` : null,
        previous: params.page > 1 ? `?page=${params.page - 1}` : null,
        results: mocks.receiptCount > 0
          ? [
              {
                id: 77,
                doc_number: 'RCV-000077',
                doc_type: 'RECEIPT',
                po: 21,
                reason_code: null,
                note: null,
                created_by: 3,
                created_at: '2026-12-16T01:30:00Z',
              },
            ]
          : [],
      },
    }
  },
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
    mocks.quantityReceived = 0
    mocks.receiptCount = 1
    mocks.receiptLoading = false
    mocks.receiptError = false
    mocks.receiptParams = []
  })

  it('shows DRAFT lifecycle controls to admins and no receive control', () => {
    renderDetail()

    expect(
      screen.getByRole('heading', { name: 'PO-000021' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('SHARK Vendor').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('$1,499.95')).toBeInTheDocument()
    expect(screen.getByText('$299.99')).toBeInTheDocument()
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

  it('shows only Receive to storekeepers for open purchase orders', () => {
    mocks.role = 'storekeeper'
    mocks.poStatus = 'ORDERED'
    renderDetail()

    expect(
      screen.getByRole('link', { name: 'Receive' }),
    ).toHaveAttribute('href', '/purchase-orders/21/receive')
    expect(
      screen.queryByRole('link', { name: 'Edit purchase order' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /mark ordered/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /cancel/i }),
    ).not.toBeInTheDocument()
  })

  it('describes a partially received cancellation as remainder-only', async () => {
    mocks.poStatus = 'PARTIALLY_RECEIVED'
    const user = userEvent.setup()
    renderDetail()

    await user.click(
      screen.getByRole('button', { name: 'Cancel purchase order remainder' }),
    )

    const dialog = screen.getByRole('dialog')
    expect(
      within(dialog).getByRole('heading', {
        name: 'Cancel the remainder of PO-000021?',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'Already received stock remains. Only the unreceived remainder will be cancelled.',
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Cancel remainder' }),
    ).toBeInTheDocument()
  })

  it('describes a draft cancellation as cancelling the purchase order', async () => {
    const user = userEvent.setup()
    renderDetail()

    await user.click(
      screen.getByRole('button', { name: 'Cancel purchase order' }),
    )

    const dialog = screen.getByRole('dialog')
    expect(
      within(dialog).getByText(
        'This cancels the purchase order and all unreceived quantities.',
      ),
    ).toBeInTheDocument()
  })

  it('disables the mark-ordered confirmation while the action is pending', async () => {
    const user = userEvent.setup()
    const view = renderDetail()

    await user.click(screen.getByRole('button', { name: 'Mark ordered' }))
    mocks.markPending = true
    view.rerender(
      <MemoryRouter initialEntries={['/purchase-orders/21']}>
        <Routes>
          <Route
            path="/purchase-orders/:id"
            element={<PurchaseOrderDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('button', { name: 'Mark ordered in progress' }),
    ).toBeDisabled()
  })

  it('disables remainder cancellation confirmation while the action is pending', async () => {
    mocks.poStatus = 'PARTIALLY_RECEIVED'
    const user = userEvent.setup()
    const view = renderDetail()

    await user.click(
      screen.getByRole('button', { name: 'Cancel purchase order remainder' }),
    )
    mocks.cancelPending = true
    view.rerender(
      <MemoryRouter initialEntries={['/purchase-orders/21']}>
        <Routes>
          <Route
            path="/purchase-orders/:id"
            element={<PurchaseOrderDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('button', { name: 'Cancel remainder in progress' }),
    ).toBeDisabled()
  })

  it.each(['ORDERED', 'PARTIALLY_RECEIVED'] as const)(
    'shows Receive to admins when the PO is %s',
    (status) => {
      mocks.poStatus = status
      renderDetail()

      expect(
        screen.getByRole('link', { name: 'Receive' }),
      ).toHaveAttribute('href', '/purchase-orders/21/receive')
    },
  )

  it('shows Receive for a storekeeper on a partially received PO', () => {
    mocks.role = 'storekeeper'
    mocks.poStatus = 'PARTIALLY_RECEIVED'
    renderDetail()

    expect(
      screen.getByRole('link', { name: 'Receive' }),
    ).toHaveAttribute('href', '/purchase-orders/21/receive')
  })

  it('hides Receive for closed or draft POs', () => {
    for (const status of ['DRAFT', 'RECEIVED', 'CANCELLED'] as const) {
      mocks.poStatus = status
      const view = renderDetail()
      expect(screen.queryByRole('link', { name: 'Receive' })).not.toBeInTheDocument()
      view.unmount()
    }
  })

  it('hides every lifecycle action for terminal POs and both roles', () => {
    for (const role of ['admin', 'storekeeper'] as const) {
      for (const status of ['RECEIVED', 'CANCELLED'] as const) {
        mocks.role = role
        mocks.poStatus = status
        const view = renderDetail()

        expect(
          screen.queryByRole('link', { name: 'Receive' }),
        ).not.toBeInTheDocument()
        expect(
          screen.queryByRole('link', { name: 'Edit purchase order' }),
        ).not.toBeInTheDocument()
        expect(
          screen.queryByRole('button', { name: /mark ordered|cancel/i }),
        ).not.toBeInTheDocument()
        view.unmount()
      }
    }
  })

  it('shows the remaining quantity and labels it as cancelled for cancelled POs', () => {
    mocks.poStatus = 'CANCELLED'
    mocks.quantityReceived = 2
    renderDetail()

    const lineTable = screen.getAllByRole('table')[0]
    expect(
      within(lineTable).getByRole('columnheader', {
        name: 'Cancelled remainder',
      }),
    ).toBeInTheDocument()
    const line = within(lineTable).getAllByRole('row')[1]
    expect(within(line).getByRole('cell', { name: '3' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Any unreceived quantities were cancelled and are not expected.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /cancel/i }),
    ).not.toBeInTheDocument()
  })

  it('shows ordered, received, and outstanding quantities', () => {
    mocks.poStatus = 'PARTIALLY_RECEIVED'
    mocks.quantityReceived = 2
    renderDetail()

    const lineTable = screen.getAllByRole('table')[0]
    expect(
      within(lineTable).getByRole('columnheader', { name: 'Ordered' }),
    ).toBeInTheDocument()
    expect(
      within(lineTable).getByRole('columnheader', { name: 'Received' }),
    ).toBeInTheDocument()
    expect(
      within(lineTable).getByRole('columnheader', { name: 'Outstanding' }),
    ).toBeInTheDocument()
    const line = within(lineTable).getAllByRole('row')[1]
    expect(within(line).getByRole('cell', { name: '5' })).toBeInTheDocument()
    expect(within(line).getByRole('cell', { name: '2' })).toBeInTheDocument()
    expect(within(line).getByRole('cell', { name: '3' })).toBeInTheDocument()
  })

  it('links receipt numbers to stock document detail', () => {
    mocks.poStatus = 'PARTIALLY_RECEIVED'
    renderDetail()

    expect(screen.getByRole('heading', { name: 'Receipts' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'RCV-000077' }),
    ).toHaveAttribute('href', '/stock/documents/77')
  })

  it('paginates receipt history with the existing query parameters', async () => {
    mocks.receiptCount = 21
    const user = userEvent.setup()
    renderDetail()

    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next page' }))

    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
    expect(mocks.receiptParams[mocks.receiptParams.length - 1]).toEqual({
      page: 2,
      page_size: 20,
      po: 21,
      doc_type: 'RECEIPT',
    })
  })

  it('preserves receipt loading, error, and empty states', () => {
    mocks.receiptLoading = true
    const loading = renderDetail()
    expect(screen.getByText('Loading receipts...')).toBeInTheDocument()
    loading.unmount()

    mocks.receiptLoading = false
    mocks.receiptError = true
    const error = renderDetail()
    expect(
      screen.getByText('Receipts could not be loaded.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
    error.unmount()

    mocks.receiptError = false
    mocks.receiptCount = 0
    renderDetail()
    expect(screen.getByText('No receipts recorded.')).toBeInTheDocument()
  })
})

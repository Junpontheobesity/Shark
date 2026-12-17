import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  receiveMutate: vi.fn(),
  receivePending: false,
  poStatus: 'ORDERED' as
    | 'DRAFT'
    | 'ORDERED'
    | 'PARTIALLY_RECEIVED'
    | 'RECEIVED'
    | 'CANCELLED',
  requestKey: '00000000-0000-4000-8000-000000000001',
  regenerateRequestKey: vi.fn(),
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
      notes: null,
      created_by: 3,
      lines: [
        {
          id: 41,
          product: 12,
          quantity_ordered: 5,
          quantity_received: 2,
          unit_cost: '299.99',
        },
      ],
      created_at: '2026-12-15T00:00:00Z',
      updated_at: '2026-12-15T00:00:00Z',
    },
  }),
}))

vi.mock('@/features/stock/hooks', () => ({
  useReceiveStock: () => ({
    mutateAsync: mocks.receiveMutate,
    isPending: mocks.receivePending,
  }),
}))

vi.mock('@/features/stock/useRequestKey', () => ({
  useRequestKey: () => ({
    requestKey: mocks.requestKey,
    regenerateRequestKey: mocks.regenerateRequestKey,
  }),
}))

import { PurchaseOrderReceivePage } from './PurchaseOrderReceivePage'

function renderReceive() {
  return render(
    <MemoryRouter initialEntries={['/purchase-orders/21/receive']}>
      <Routes>
        <Route
          path="/purchase-orders/:id/receive"
          element={<PurchaseOrderReceivePage />}
        />
        <Route
          path="/purchase-orders/:id"
          element={<div>Purchase order detail</div>}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PurchaseOrderReceivePage', () => {
  beforeEach(() => {
    mocks.receivePending = false
    mocks.poStatus = 'ORDERED'
    mocks.receiveMutate.mockReset()
    mocks.regenerateRequestKey.mockReset()
  })

  it('blocks quantities above the outstanding amount', async () => {
    const user = userEvent.setup()
    renderReceive()

    await user.clear(screen.getByLabelText('Received quantity'))
    await user.type(screen.getByLabelText('Received quantity'), '4')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    expect(
      await screen.findByText('Cannot exceed 3 outstanding units'),
    ).toBeInTheDocument()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
  })

  it('requires at least one positive quantity', async () => {
    const user = userEvent.setup()
    renderReceive()

    await user.clear(screen.getByLabelText('Received quantity'))
    await user.type(screen.getByLabelText('Received quantity'), '0')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    expect(
      await screen.findByText('Enter a quantity for at least one line'),
    ).toBeInTheDocument()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
  })

  it('submits positive receipt lines with the request key', async () => {
    mocks.receiveMutate.mockResolvedValue({ id: 77 })
    const user = userEvent.setup()
    renderReceive()

    await user.clear(screen.getByLabelText('Received quantity'))
    await user.type(screen.getByLabelText('Received quantity'), '2')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    await waitFor(() => {
      expect(mocks.receiveMutate).toHaveBeenCalledWith({
        po: 21,
        request_key: mocks.requestKey,
        lines: [{ po_item: 41, quantity: 2 }],
      })
    })
    expect(mocks.regenerateRequestKey).toHaveBeenCalledTimes(1)
  })

  it('disables submit while pending and prevents duplicate submit', () => {
    mocks.receivePending = true
    renderReceive()

    const submit = screen.getByRole('button', { name: 'Receiving stock...' })

    expect(submit).toBeDisabled()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
  })

  it('submits only once when the receive button is double-clicked', async () => {
    mocks.receivePending = false
    mocks.receiveMutate.mockImplementation(
      () => new Promise(() => undefined),
    )
    const user = userEvent.setup()
    renderReceive()

    await user.clear(screen.getByLabelText('Received quantity'))
    await user.type(screen.getByLabelText('Received quantity'), '1')
    await user.dblClick(
      screen.getByRole('button', { name: 'Receive stock' }),
    )

    expect(mocks.receiveMutate).toHaveBeenCalledTimes(1)
  })

  it('does not offer receive controls for a received or cancelled PO', () => {
    mocks.poStatus = 'RECEIVED'
    renderReceive()

    expect(
      screen.getByText('This purchase order cannot receive stock.'),
    ).toBeInTheDocument()
  })
})

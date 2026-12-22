import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/apiClient'

const mocks = vi.hoisted(() => ({
  receiveMutate: vi.fn(),
  receivePending: false,
  getProduct: vi.fn(),
  allReceived: false,
  successToast: vi.fn(),
  errorToast: vi.fn(),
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
      supplier_name: 'SHARK Vendor',
      status: mocks.poStatus,
      order_date: '2026-12-15',
      expected_date: '2026-12-22',
      notes: null,
      created_by: 3,
      line_count: 2,
      outstanding_quantity: mocks.allReceived ? 0 : 6,
      total_cost: mocks.allReceived ? '608.48' : '1533.95',
      lines: [
        {
          id: 41,
          product: 12,
          quantity_ordered: mocks.allReceived ? 2 : 5,
          quantity_received: 2,
          unit_cost: '299.99',
        },
        {
          id: 42,
          product: 13,
          quantity_ordered: mocks.allReceived ? 1 : 4,
          quantity_received: 1,
          unit_cost: '8.50',
        },
      ],
      created_at: '2026-12-15T00:00:00Z',
      updated_at: '2026-12-15T00:00:00Z',
    },
  }),
}))

vi.mock('@/features/products/api', () => ({
  getProduct: mocks.getProduct,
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

vi.mock('sonner', () => ({
  toast: {
    success: mocks.successToast,
    error: mocks.errorToast,
  },
}))

import { PurchaseOrderReceivePage } from './PurchaseOrderReceivePage'

const serializedProduct = {
  id: 12,
  sku: 'PHONE-012',
  name: 'Serialized Phone',
  unit_cost: '299.99',
  quantity_on_hand: 8,
  is_active: true,
  tracks_serial: 1,
}

const ordinaryProduct = {
  id: 13,
  sku: 'CABLE-013',
  name: 'USB-C Cable',
  unit_cost: '8.50',
  quantity_on_hand: 16,
  is_active: true,
  tracks_serial: 0,
}

function renderReceive() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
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
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function quantityInput(line: number) {
  return screen.getByRole('spinbutton', {
    name: new RegExp(`line ${line}$`),
  })
}

describe('PurchaseOrderReceivePage', () => {
  beforeEach(() => {
    mocks.receivePending = false
    mocks.poStatus = 'ORDERED'
    mocks.allReceived = false
    mocks.receiveMutate.mockReset()
    mocks.getProduct.mockReset()
    mocks.getProduct.mockImplementation((id: number) =>
      Promise.resolve(id === 12 ? serializedProduct : ordinaryProduct),
    )
    mocks.regenerateRequestKey.mockReset()
    mocks.successToast.mockReset()
    mocks.errorToast.mockReset()
  })

  it('shows product names and serial fields only for serialized products', async () => {
    const user = userEvent.setup()
    renderReceive()

    expect(await screen.findByText('Serialized Phone')).toBeInTheDocument()
    expect(screen.getByText('USB-C Cable')).toBeInTheDocument()
    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '1')
    expect(
      screen.getByRole('textbox', { name: 'Serial numbers for Serialized Phone' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: 'Serial numbers for USB-C Cable' }),
    ).not.toBeInTheDocument()
  })

  it('blocks submission while product metadata is loading', async () => {
    let resolveProduct: ((value: typeof serializedProduct) => void) | undefined
    const user = userEvent.setup()
    const loadingProduct = new Promise<typeof serializedProduct>((resolve) => {
      resolveProduct = resolve
    })
    mocks.getProduct.mockImplementation((id: number) =>
      id === 12 ? loadingProduct : Promise.resolve(ordinaryProduct),
    )
    renderReceive()

    expect(
      await screen.findByRole('status', { name: 'Loading product details...' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Receive stock' })).toBeDisabled()
    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '1')
    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '1')
    fireEvent.submit(screen.getByRole('form', { name: 'Receive stock form' }))
    expect(mocks.receiveMutate).not.toHaveBeenCalled()

    await act(async () => {
      resolveProduct?.(serializedProduct)
    })
    expect(
      await screen.findByRole('textbox', {
        name: 'Serial numbers for Serialized Phone',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Receive stock' })).toBeEnabled()
  })

  it('blocks submission when product metadata fails and allows retry', async () => {
    let shouldFailSerializedProduct = true
    mocks.getProduct.mockImplementation((id: number) => {
      if (id === 12 && shouldFailSerializedProduct) {
        shouldFailSerializedProduct = false
        return Promise.reject(new Error('Product lookup failed'))
      }
      return Promise.resolve(id === 12 ? serializedProduct : ordinaryProduct)
    })
    const user = userEvent.setup()
    renderReceive()
    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '1')

    expect(
      await screen.findByText('Product details could not be loaded.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Receive stock' })).toBeDisabled()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Retry product details' }))

    expect(
      await screen.findByRole('textbox', {
        name: 'Serial numbers for Serialized Phone',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Receive stock' })).toBeEnabled()
  })

  it('blocks quantities above the outstanding amount', async () => {
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '4')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    expect(
      await screen.findByText('Cannot exceed 3 outstanding units'),
    ).toBeInTheDocument()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
  })

  it('requires at least one positive quantity', async () => {
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '0')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    expect(
      await screen.findByText('Enter a quantity for at least one line'),
    ).toBeInTheDocument()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
  })

  it.each([-1, 1.5])('rejects invalid quantity %s', async (quantity) => {
    const user = userEvent.setup()
    renderReceive()

    fireEvent.change(quantityInput(1), { target: { value: String(quantity) } })
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    expect(
      await screen.findByText(
        'Quantity must be a whole number of zero or more',
      ),
    ).toBeInTheDocument()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
  })

  it.each([
    ['too few', 'PHONE-A'],
    ['too many', 'PHONE-A\nPHONE-B\nPHONE-C'],
  ])('rejects %s serials for a two-unit receipt', async (_case, serials) => {
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '2')
    fireEvent.change(
      screen.getByRole('textbox', {
        name: 'Serial numbers for Serialized Phone',
      }),
      { target: { value: serials } },
    )
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    expect(
      await screen.findByText('Enter exactly 2 serial numbers'),
    ).toBeInTheDocument()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
  })

  it('submits serials only for tracked lines in a mixed receipt', async () => {
    mocks.receiveMutate.mockResolvedValue({ id: 77 })
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '2')
    await user.type(
      screen.getByRole('textbox', { name: 'Serial numbers for Serialized Phone' }),
      ' phone-a \nphone-b ',
    )
    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '1')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: 'Confirm stock receipt?' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(/2 lines \(3 units, 2 serial numbers\)/),
    ).toBeInTheDocument()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: 'Confirm receipt' }))

    await waitFor(() => {
      expect(mocks.receiveMutate).toHaveBeenCalledWith({
        po: 21,
        request_key: mocks.requestKey,
        lines: [
          { po_item: 41, quantity: 2, serials: ['PHONE-A', 'PHONE-B'] },
          { po_item: 42, quantity: 1 },
        ],
      })
      expect(mocks.successToast).toHaveBeenCalledWith('Stock received.')
    })
    expect(mocks.regenerateRequestKey).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Purchase order detail')).toBeInTheDocument()
  })

  it('omits lines with zero received quantity', async () => {
    mocks.receiveMutate.mockResolvedValue({ id: 77 })
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '1')
    await user.type(
      screen.getByRole('textbox', { name: 'Serial numbers for Serialized Phone' }),
      'PHONE-A',
    )
    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '0')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByText(/1 line \(1 unit, 1 serial number\)/),
    ).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Confirm receipt' }))

    await waitFor(() => {
      expect(mocks.receiveMutate).toHaveBeenCalledWith({
        po: 21,
        request_key: mocks.requestKey,
        lines: [{ po_item: 41, quantity: 1, serials: ['PHONE-A'] }],
      })
    })
  })

  it('submits ordinary product lines without serial arrays', async () => {
    mocks.receiveMutate.mockResolvedValue({ id: 78 })
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '1')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/1 line \(1 unit\)/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Confirm receipt' }))

    await waitFor(() => {
      expect(mocks.receiveMutate).toHaveBeenCalledWith({
        po: 21,
        request_key: mocks.requestKey,
        lines: [{ po_item: 42, quantity: 1 }],
      })
    })
  })

  it('cancelling the confirm dialog preserves form values and does not submit', async () => {
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '1')
    await user.type(
      screen.getByRole('textbox', { name: 'Serial numbers for Serialized Phone' }),
      'PHONE-A',
    )
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
    expect(quantityInput(1)).toHaveValue(1)
    expect(
      screen.getByRole('textbox', { name: 'Serial numbers for Serialized Phone' }),
    ).toHaveValue('PHONE-A')
  })

  it('restores focus to Receive stock when pressing Escape in the confirm dialog', async () => {
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '1')
    const submitButton = screen.getByRole('button', { name: 'Receive stock' })
    await user.click(submitButton)

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
    expect(quantityInput(2)).toHaveValue(1)
    expect(submitButton).toHaveFocus()
  })

  it('reuses the request key after failure and regenerates only after success', async () => {
    mocks.receiveMutate
      .mockRejectedValueOnce(new Error('Temporary failure'))
      .mockResolvedValueOnce({ id: 79 })
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '1')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm receipt',
      }),
    )
    await waitFor(() => expect(mocks.receiveMutate).toHaveBeenCalledTimes(1))
    expect(mocks.regenerateRequestKey).not.toHaveBeenCalled()

    await user.click(await screen.findByRole('button', { name: 'Receive stock' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm receipt',
      }),
    )
    await waitFor(() => expect(mocks.receiveMutate).toHaveBeenCalledTimes(2))
    expect(mocks.receiveMutate.mock.calls[0][0].request_key).toBe(
      mocks.requestKey,
    )
    expect(mocks.receiveMutate.mock.calls[1][0].request_key).toBe(
      mocks.requestKey,
    )
    expect(mocks.regenerateRequestKey).toHaveBeenCalledTimes(1)
  })

  it('allows editing quantities and retrying with the same request key after failure', async () => {
    mocks.receiveMutate
      .mockRejectedValueOnce(new Error('Temporary failure'))
      .mockResolvedValueOnce({ id: 80 })
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '1')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm receipt',
      }),
    )
    await waitFor(() => expect(mocks.receiveMutate).toHaveBeenCalledTimes(1))
    expect(mocks.regenerateRequestKey).not.toHaveBeenCalled()

    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '2')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))

    const retryDialog = await screen.findByRole('dialog')
    expect(within(retryDialog).getByText(/1 line \(2 units\)/)).toBeInTheDocument()
    await user.click(
      within(retryDialog).getByRole('button', { name: 'Confirm receipt' }),
    )

    await waitFor(() => expect(mocks.receiveMutate).toHaveBeenCalledTimes(2))
    expect(mocks.receiveMutate.mock.calls[0][0]).toEqual({
      po: 21,
      request_key: mocks.requestKey,
      lines: [{ po_item: 42, quantity: 1 }],
    })
    expect(mocks.receiveMutate.mock.calls[1][0]).toEqual({
      po: 21,
      request_key: mocks.requestKey,
      lines: [{ po_item: 42, quantity: 2 }],
    })
    expect(mocks.regenerateRequestKey).toHaveBeenCalledTimes(1)
  })

  it('surfaces idempotency conflict errors without regenerating request key', async () => {
    const conflictMessage =
      'The request key was already used with a different stock operation or payload.'
    mocks.receiveMutate.mockRejectedValueOnce(
      new ApiError({
        code: 'idempotency_conflict',
        status: 409,
        message: conflictMessage,
        details: {},
      }),
    )
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '1')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm receipt',
      }),
    )

    await waitFor(() => {
      expect(mocks.errorToast).toHaveBeenCalledWith(conflictMessage)
    })
    expect(mocks.regenerateRequestKey).not.toHaveBeenCalled()
  })

  it('disables submit while pending and prevents duplicate submit', () => {
    mocks.receivePending = true
    renderReceive()

    const submit = screen.getByRole('button', { name: 'Receiving stock...' })

    expect(submit).toBeDisabled()
    expect(quantityInput(1)).toBeDisabled()
    expect(mocks.receiveMutate).not.toHaveBeenCalled()
  })

  it('disables all editable controls while the request is in flight', async () => {
    mocks.receiveMutate.mockImplementation(
      () => new Promise(() => undefined),
    )
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(1))
    await user.type(quantityInput(1), '1')
    await user.type(
      screen.getByRole('textbox', { name: 'Serial numbers for Serialized Phone' }),
      'PHONE-A',
    )
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm receipt',
      }),
    )

    expect(
      await screen.findByRole('button', { name: 'Confirm receipt in progress' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Receiving stock...', hidden: true }),
    ).toBeDisabled()
    expect(
      screen.getByRole('spinbutton', { name: /line 1$/, hidden: true }),
    ).toBeDisabled()
    expect(
      screen.getByRole('spinbutton', { name: /line 2$/, hidden: true }),
    ).toBeDisabled()
    expect(
      screen.getByRole('textbox', {
        name: 'Serial numbers for Serialized Phone',
        hidden: true,
      }),
    ).toBeDisabled()
  })

  it('submits only once when the confirm receipt button is double-clicked', async () => {
    mocks.receivePending = false
    mocks.receiveMutate.mockImplementation(
      () => new Promise(() => undefined),
    )
    const user = userEvent.setup()
    renderReceive()

    await user.clear(quantityInput(2))
    await user.type(quantityInput(2), '1')
    await user.click(screen.getByRole('button', { name: 'Receive stock' }))
    const dialog = await screen.findByRole('dialog')
    await user.dblClick(
      within(dialog).getByRole('button', { name: 'Confirm receipt' }),
    )

    expect(mocks.receiveMutate).toHaveBeenCalledTimes(1)
  })

  it.each(['RECEIVED', 'CANCELLED', 'DRAFT'] as const)(
    'does not offer receive controls for a %s PO',
    (status) => {
      mocks.poStatus = status
      renderReceive()

      expect(
        screen.getByText('This purchase order cannot receive stock.'),
      ).toBeInTheDocument()
    },
  )

  it('explains when an open PO has no outstanding quantities', () => {
    mocks.allReceived = true
    renderReceive()

    expect(
      screen.getByText(
        'No outstanding quantities remain on this purchase order.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Receive stock' })).toBeNull()
  })
})

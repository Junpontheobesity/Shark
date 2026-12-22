import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { AdjustStockPage } from './AdjustStockPage'

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  }
  if (!Element.prototype.scrollIntoView) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      value: vi.fn(),
      writable: true,
    })
  }
})

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  regenerateRequestKey: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  products: [
    {
      id: 1,
      sku: 'MOUSE-01',
      name: 'Wireless Mouse',
      unit_cost: '15.00',
      quantity_on_hand: 10,
      is_active: true,
      tracks_serial: 0,
    },
    {
      id: 2,
      sku: 'LAP-01',
      name: 'Laptop Pro',
      unit_cost: '900.00',
      quantity_on_hand: 3,
      is_active: true,
      tracks_serial: 1,
    },
  ],
}))

vi.mock('@/features/products/hooks', () => ({
  useProductSearch: () => ({
    data: { results: mocks.products },
    isLoading: false,
    error: null,
  }),
}))

vi.mock('../hooks', () => ({
  useAdjustStock: () => ({
    mutateAsync: mocks.mutateAsync,
    isPending: false,
  }),
}))

vi.mock('../useRequestKey', () => ({
  useRequestKey: () => ({
    requestKey: 'req-adjust-key-1',
    regenerateRequestKey: mocks.regenerateRequestKey,
  }),
}))

vi.mock('sonner', () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}))

function renderPage() {
  return render(
    <MemoryRouter>
      <AdjustStockPage />
    </MemoryRouter>,
  )
}

describe('AdjustStockPage', () => {
  beforeEach(() => {
    mocks.mutateAsync.mockReset()
    mocks.mutateAsync.mockResolvedValue({ id: 99, doc_number: 'ADJ-000099' })
    mocks.regenerateRequestKey.mockReset()
    mocks.toastSuccess.mockReset()
    mocks.toastError.mockReset()
  })

  it('requires a note and blocks zero-delta adjustments', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('combobox', { name: 'Select product' }))
    await user.click(await screen.findByText('Wireless Mouse'))

    expect(screen.getByLabelText('Delta for line 1')).toHaveTextContent('0')

    await user.click(screen.getByRole('button', { name: 'Post adjustment' }))

    expect(
      await screen.findByText('Enter a reason or note for this adjustment'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Counted quantity matches current stock; no adjustment needed'),
    ).toBeInTheDocument()
    expect(mocks.mutateAsync).not.toHaveBeenCalled()
  })

  it('posts a non-serialized adjustment with delta preview and regenerates request key', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.type(
      screen.getByRole('textbox', { name: 'Note' }),
      'Cycle count recount',
    )
    await user.click(screen.getByRole('combobox', { name: 'Select product' }))
    await user.click(await screen.findByText('Wireless Mouse'))

    const countedInput = screen.getByLabelText('Counted quantity for line 1')
    await user.clear(countedInput)
    await user.type(countedInput, '14')

    expect(screen.getByLabelText('Delta for line 1')).toHaveTextContent('+4')

    await user.click(screen.getByRole('button', { name: 'Post adjustment' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Confirm stock adjustment?')).toBeInTheDocument()
    expect(within(dialog).getByText(/Post adjustment for 1 line \(\+4\)\?/)).toBeInTheDocument()
    expect(mocks.mutateAsync).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Confirm adjustment' }))

    await waitFor(() => {
      expect(mocks.mutateAsync).toHaveBeenCalledWith({
        request_key: 'req-adjust-key-1',
        note: 'Cycle count recount',
        lines: [{ product: 1, counted_quantity: 14 }],
      })
    })
    expect(mocks.regenerateRequestKey).toHaveBeenCalledTimes(1)
  })

  it('validates exact serial count for tracked products on negative adjustments', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.type(
      screen.getByRole('textbox', { name: 'Note' }),
      'Missing units found',
    )
    await user.click(screen.getByRole('combobox', { name: 'Select product' }))
    await user.click(await screen.findByText('Laptop Pro'))

    const countedInput = screen.getByLabelText('Counted quantity for line 1')
    await user.clear(countedInput)
    await user.type(countedInput, '1')

    expect(screen.getByLabelText('Delta for line 1')).toHaveTextContent('-2')

    const serials = screen.getByRole('textbox', {
      name: 'Serial numbers for adjustment line 1',
    })
    await user.type(serials, 'SN-001')
    await user.click(screen.getByRole('button', { name: 'Post adjustment' }))

    expect(
      await screen.findByText('Enter exactly 2 serial numbers'),
    ).toBeInTheDocument()
    expect(mocks.mutateAsync).not.toHaveBeenCalled()

    await user.type(serials, '{Enter}sn-002')
    await user.click(screen.getByRole('button', { name: 'Post adjustment' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/1 line \(-2, 2 serial numbers\)/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Confirm adjustment' }))

    await waitFor(() => {
      expect(mocks.mutateAsync).toHaveBeenCalledWith({
        request_key: 'req-adjust-key-1',
        note: 'Missing units found',
        lines: [
          {
            product: 2,
            counted_quantity: 1,
            serials: ['SN-001', 'SN-002'],
          },
        ],
      })
    })
  })

  it('cancelling or pressing Escape in confirm dialog preserves values and restores focus', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.type(
      screen.getByRole('textbox', { name: 'Note' }),
      'Cycle count recount',
    )
    await user.click(screen.getByRole('combobox', { name: 'Select product' }))
    await user.click(await screen.findByText('Wireless Mouse'))
    const countedInput = screen.getByLabelText('Counted quantity for line 1')
    await user.clear(countedInput)
    await user.type(countedInput, '14')

    const submitButton = screen.getByRole('button', { name: 'Post adjustment' })
    await user.click(submitButton)
    const cancelDialog = await screen.findByRole('dialog')
    await user.click(within(cancelDialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(mocks.mutateAsync).not.toHaveBeenCalled()
    expect(submitButton).toHaveFocus()
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveValue('Cycle count recount')

    await user.click(submitButton)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(mocks.mutateAsync).not.toHaveBeenCalled()
    expect(submitButton).toHaveFocus()
    expect(countedInput).toHaveValue(14)
  })

  it('reuses request key after failure and regenerates only after success', async () => {
    const user = userEvent.setup()
    mocks.mutateAsync
      .mockRejectedValueOnce(new Error('network failure'))
      .mockResolvedValueOnce({ id: 100, doc_number: 'ADJ-000100' })
    renderPage()

    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Variance')
    await user.click(screen.getByRole('combobox', { name: 'Select product' }))
    await user.click(await screen.findByText('Wireless Mouse'))
    const countedInput = screen.getByLabelText('Counted quantity for line 1')
    await user.clear(countedInput)
    await user.type(countedInput, '12')

    await user.click(screen.getByRole('button', { name: 'Post adjustment' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm adjustment',
      }),
    )
    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledTimes(1))
    expect(mocks.regenerateRequestKey).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Post adjustment' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm adjustment',
      }),
    )
    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledTimes(2))
    expect(mocks.mutateAsync.mock.calls[0][0].request_key).toBe('req-adjust-key-1')
    expect(mocks.mutateAsync.mock.calls[1][0].request_key).toBe('req-adjust-key-1')
    expect(mocks.regenerateRequestKey).toHaveBeenCalledTimes(1)
  })

  it('submits only once when confirm adjustment is double-clicked', async () => {
    const user = userEvent.setup()
    mocks.mutateAsync.mockImplementation(() => new Promise(() => undefined))
    renderPage()

    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Variance')
    await user.click(screen.getByRole('combobox', { name: 'Select product' }))
    await user.click(await screen.findByText('Wireless Mouse'))
    const countedInput = screen.getByLabelText('Counted quantity for line 1')
    await user.clear(countedInput)
    await user.type(countedInput, '12')

    await user.click(screen.getByRole('button', { name: 'Post adjustment' }))
    const dialog = await screen.findByRole('dialog')
    await user.dblClick(within(dialog).getByRole('button', { name: 'Confirm adjustment' }))

    expect(mocks.mutateAsync).toHaveBeenCalledTimes(1)
  })

  it('surfaces 409 idempotency_conflict without regenerating request key', async () => {
    const user = userEvent.setup()
    const { ApiError } = await import('@/lib/apiClient')
    const conflictMessage =
      'The request key was already used with a different stock operation or payload.'
    mocks.mutateAsync.mockRejectedValueOnce(
      new ApiError({
        code: 'idempotency_conflict',
        status: 409,
        message: conflictMessage,
        details: {},
      }),
    )
    renderPage()

    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Variance')
    await user.click(screen.getByRole('combobox', { name: 'Select product' }))
    await user.click(await screen.findByText('Wireless Mouse'))
    const countedInput = screen.getByLabelText('Counted quantity for line 1')
    await user.clear(countedInput)
    await user.type(countedInput, '12')

    await user.click(screen.getByRole('button', { name: 'Post adjustment' }))
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm adjustment',
      }),
    )

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(conflictMessage)
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(mocks.regenerateRequestKey).not.toHaveBeenCalled()
  })
})

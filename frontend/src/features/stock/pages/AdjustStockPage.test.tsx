import { render, screen } from '@testing-library/react'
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

    expect(mocks.mutateAsync).toHaveBeenCalledWith({
      request_key: 'req-adjust-key-1',
      note: 'Cycle count recount',
      lines: [{ product: 1, counted_quantity: 14 }],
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

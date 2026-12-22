import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { IssueStockPage } from './IssueStockPage'

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  regenerateRequestKey: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  isPending: false,
}))

vi.mock('@/features/stock/hooks', () => ({
  useIssueStock: () => ({
    mutateAsync: mocks.mutateAsync,
    isPending: mocks.isPending,
  }),
}))

vi.mock('@/features/stock/useRequestKey', () => ({
  useRequestKey: () => ({
    requestKey: 'issue-request-key',
    regenerateRequestKey: mocks.regenerateRequestKey,
  }),
}))

vi.mock('@/features/products/hooks', () => ({
  useProductSearch: () => ({
    data: {
      results: [
        {
          id: 12,
          sku: 'SPK-012',
          name: 'Wireless Speaker',
          unit_cost: '25.00',
          quantity_on_hand: 1,
          is_active: true,
          tracks_serial: 0,
        },
        {
          id: 13,
          sku: 'PHONE-013',
          name: 'Tracked Phone',
          unit_cost: '299.00',
          quantity_on_hand: 5,
          is_active: true,
          tracks_serial: 1,
        },
      ],
    },
    isLoading: false,
    error: null,
  }),
}))

vi.mock('sonner', () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}))

class TestResizeObserver implements ResizeObserver {
  constructor(_callback: ResizeObserverCallback) {}
  observe(_target: Element): void {}
  unobserve(_target: Element): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.isPending = false
  globalThis.ResizeObserver = TestResizeObserver
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    value: vi.fn(),
    configurable: true,
  })
})

function renderPage() {
  return render(
    <MemoryRouter>
      <IssueStockPage />
    </MemoryRouter>,
  )
}

describe('IssueStockPage', () => {
  it('requires a reason and at least one line', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Remove line item 1' }))
    await user.click(screen.getByRole('button', { name: 'Issue stock' }))

    expect(await screen.findByText('Select a reason', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('At least one line is required')).toBeInTheDocument()
  })

  it('reuses the request key after a retry and regenerates it after success', async () => {
    const user = userEvent.setup()
    mocks.mutateAsync
      .mockRejectedValueOnce(new Error('network failure'))
      .mockResolvedValueOnce({ id: 1 })
    renderPage()

    fireEvent.change(screen.getByLabelText('Reason'), {
      target: { value: 'INTERNAL_USE' },
    })
    const row = screen.getByRole('group', { name: 'Line item 1' })
    await user.click(within(row).getByRole('combobox', { name: 'Select product' }))
    await user.click(screen.getByRole('option', { name: /SPK-012.*Wireless Speaker/ }))
    await user.clear(within(row).getByRole('spinbutton', { name: 'Quantity for line item 1' }))
    await user.type(within(row).getByRole('spinbutton', { name: 'Quantity for line item 1' }), '2')

    await user.click(screen.getByRole('button', { name: 'Issue stock' }))
    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledTimes(1))
    await user.click(screen.getByRole('button', { name: 'Issue stock' }))
    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledTimes(2))

    expect(mocks.mutateAsync).toHaveBeenNthCalledWith(1, {
      request_key: 'issue-request-key',
      reason_code: 'INTERNAL_USE',
      lines: [{ product: 12, quantity: 2 }],
    })
    expect(mocks.mutateAsync).toHaveBeenNthCalledWith(2, {
      request_key: 'issue-request-key',
      reason_code: 'INTERNAL_USE',
      lines: [{ product: 12, quantity: 2 }],
    })
    expect(mocks.regenerateRequestKey).toHaveBeenCalledTimes(1)
  })

  it('maps insufficient stock to the matching line', async () => {
    const user = userEvent.setup()
    const { ApiError } = await import('@/lib/apiClient')
    mocks.mutateAsync.mockRejectedValueOnce(new ApiError({
      code: 'insufficient_stock',
      message: 'The requested quantity exceeds stock on hand.',
      details: { product_id: '12', available: '1', requested: '2' },
    }))
    renderPage()

    fireEvent.change(screen.getByLabelText('Reason'), {
      target: { value: 'INTERNAL_USE' },
    })
    const row = screen.getByRole('group', { name: 'Line item 1' })
    await user.click(within(row).getByRole('combobox', { name: 'Select product' }))
    await user.click(screen.getByRole('option', { name: /SPK-012.*Wireless Speaker/ }))
    await user.clear(within(row).getByRole('spinbutton', { name: 'Quantity for line item 1' }))
    await user.type(within(row).getByRole('spinbutton', { name: 'Quantity for line item 1' }), '2')

    await user.click(screen.getByRole('button', { name: 'Issue stock' }))

    expect(await within(row).findByRole('alert')).toHaveTextContent(
      'Insufficient stock for Wireless Speaker: 1 available, 2 requested.',
    )
    expect(mocks.toastError).not.toHaveBeenCalled()
  })

  it('requires exact serial counts and submits normalized serials for tracked products', async () => {
    const user = userEvent.setup()
    mocks.mutateAsync.mockResolvedValueOnce({ id: 2 })
    renderPage()

    fireEvent.change(screen.getByLabelText('Reason'), {
      target: { value: 'SALE' },
    })
    const row = screen.getByRole('group', { name: 'Line item 1' })
    await user.click(within(row).getByRole('combobox', { name: 'Select product' }))
    await user.click(screen.getByRole('option', { name: /PHONE-013.*Tracked Phone/ }))
    await user.clear(within(row).getByRole('spinbutton', { name: 'Quantity for line item 1' }))
    await user.type(within(row).getByRole('spinbutton', { name: 'Quantity for line item 1' }), '2')

    const serialInput = within(row).getByRole('textbox', {
      name: 'Serial numbers for line item 1',
    })
    fireEvent.change(serialInput, { target: { value: ' phone-a ' } })
    await user.click(screen.getByRole('button', { name: 'Issue stock' }))

    expect(await within(row).findByRole('alert')).toHaveTextContent(
      'Enter exactly 2 serial numbers',
    )
    expect(mocks.mutateAsync).not.toHaveBeenCalled()

    fireEvent.change(serialInput, {
      target: { value: ' phone-a \nphone-b ' },
    })
    await user.click(screen.getByRole('button', { name: 'Issue stock' }))

    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledTimes(1))
    expect(mocks.mutateAsync).toHaveBeenCalledWith({
      request_key: 'issue-request-key',
      reason_code: 'SALE',
      lines: [{
        product: 13,
        quantity: 2,
        serials: ['PHONE-A', 'PHONE-B'],
      }],
    })
  })

  it('disables submit while pending', () => {
    mocks.isPending = true
    renderPage()

    expect(screen.getByRole('button', { name: 'Issuing stock...' })).toBeDisabled()
    expect(screen.getByRole('form', { name: 'Issue stock form' })).toHaveAttribute('aria-busy', 'true')
  })
})

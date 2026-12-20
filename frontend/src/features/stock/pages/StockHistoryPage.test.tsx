import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  stockTransactions: {
    isLoading: false,
    error: null,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 31,
          doc: 20,
          doc_type: 'ISSUE',
          product: 12,
          quantity_change: -2,
          balance_after: 3,
          unit_cost: '25.00',
          po_item: null,
          created_at: '2026-12-17T05:00:00Z',
        },
      ],
    },
  },
  stockDocuments: {
    isLoading: false,
    error: null,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 20,
          doc_number: 'ISS-00020',
          doc_type: 'ISSUE',
          po: null,
          reason_code: 'INTERNAL_USE',
          note: null,
          created_by: 2,
          created_at: '2026-12-17T05:00:00Z',
        },
      ],
    },
  },
  products: {
    data: {
      results: [{ id: 12, name: 'Bluetooth Speaker' }],
    },
  },
}))

vi.mock('@/features/stock/hooks', () => ({
  useStockTransactions: () => mocks.stockTransactions,
  useStockDocuments: () => mocks.stockDocuments,
}))

vi.mock('@/features/products/hooks', () => ({
  useProducts: () => mocks.products,
}))

import { StockHistoryPage } from './StockHistoryPage'

describe('StockHistoryPage', () => {
  beforeEach(() => {
    mocks.stockTransactions.isLoading = false
    mocks.stockDocuments.isLoading = false
  })

  it('renders the ledger and document tabs with URL filters', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter
        initialEntries={[
          '/stock/history?product=12&type=ISSUE&date_from=2026-12-01&date_to=2026-12-31',
        ]}
      >
        <StockHistoryPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Stock history' }),
    ).toBeInTheDocument()
    expect(screen.getByText('-2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Documents' }))
    expect(screen.getByText('ISS-00020')).toBeInTheDocument()
  })

  it('matches the Products filter layout and control spacing', () => {
    render(
      <MemoryRouter initialEntries={['/stock/history']}>
        <StockHistoryPage />
      </MemoryRouter>,
    )

    const productControl = screen.getByRole('combobox', {
      name: 'Product',
    })
    const filterBar = productControl.parentElement?.parentElement

    expect(filterBar).toHaveClass('gap-3', 'sm:items-end')
    expect(filterBar).not.toHaveClass('gap-2')
    expect(
      screen.getByText('Product', { selector: 'label' }),
    ).toHaveClass('leading-none')
    expect(productControl).toHaveClass('h-11')
    expect(screen.getByLabelText('From')).toHaveClass('mt-1', 'h-11')
  })

  it('renders a loading state for the ledger', () => {
    mocks.stockTransactions.isLoading = true
    render(
      <MemoryRouter initialEntries={['/stock/history']}>
        <StockHistoryPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('status', { name: 'Loading results' }),
    ).toBeInTheDocument()
  })
})

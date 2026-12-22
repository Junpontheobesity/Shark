import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const createStockTransactions = () => ({
    isLoading: false,
    error: null as Error | null,
    data: {
      count: 3,
      next: null,
      previous: null,
      results: [
        {
          id: 31,
          doc: 20,
          doc_type: 'ISSUE',
          created_by_name: 'Ana Reyes',
          product: 12,
          product_sku: 'AUD-SPK-012',
          product_name: 'Bluetooth Speaker',
          quantity_change: -2,
          balance_after: 3,
          unit_cost: '25.00',
          po_item: null,
          created_at: '2026-12-17T05:00:00Z',
        },
        {
          id: 32,
          doc: 21,
          doc_type: 'RECEIPT',
          created_by_name: 'Ana Reyes',
          product: 12,
          product_sku: 'AUD-SPK-012',
          product_name: 'Bluetooth Speaker',
          quantity_change: 4,
          balance_after: 7,
          unit_cost: '25.00',
          po_item: 15,
          created_at: '2026-12-18T05:00:00Z',
        },
        {
          id: 33,
          doc: 22,
          doc_type: 'ADJUSTMENT',
          created_by_name: 'Admin User',
          product: 99,
          product_sku: 'CMP-KB-099',
          product_name: 'Mechanical Keyboard',
          quantity_change: -1,
          balance_after: 6,
          unit_cost: '25.00',
          po_item: null,
          created_at: '2026-12-19T05:00:00Z',
        },
      ],
    },
    refetch: vi.fn(),
  })

  const createStockDocuments = () => ({
    isLoading: false,
    error: null as Error | null,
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
          created_by_name: 'Ana Reyes',
          created_at: '2026-12-17T05:00:00Z',
        },
      ],
    },
    refetch: vi.fn(),
  })

  return {
    stockTransactions: createStockTransactions(),
    stockDocuments: createStockDocuments(),
    products: {
      isLoading: false,
      error: null as Error | null,
      data: {
        results: [
          {
            id: 12,
            sku: 'AUD-SPK-012',
            name: 'Bluetooth Speaker',
            unit_cost: '25.00',
            quantity_on_hand: 3,
            is_active: true,
            tracks_serial: 0,
          },
        ],
      },
    },
    productDetail: {
      data: {
        id: 12,
        sku: 'AUD-SPK-012',
        name: 'Bluetooth Speaker',
        unit_cost: '25.00',
        quantity_on_hand: 3,
        is_active: true,
        tracks_serial: 0,
      },
    },
    createStockTransactions,
    createStockDocuments,
    useStockTransactions: vi.fn(),
    useStockDocuments: vi.fn(),
    useProductSearch: vi.fn(),
    useProduct: vi.fn(),
  }
})

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: 'admin' }),
}))

vi.mock('@/features/stock/hooks', () => ({
  useStockTransactions: mocks.useStockTransactions,
  useStockDocuments: mocks.useStockDocuments,
}))

vi.mock('@/features/products/hooks', () => ({
  useProductSearch: mocks.useProductSearch,
  useProduct: mocks.useProduct,
}))

import { StockHistoryPage } from './StockHistoryPage'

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

function LocationSearch() {
  const { search } = useLocation()
  return <output data-testid="location-search">{search}</output>
}

function renderHistoryPage(initialEntry = '/stock/history') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <StockHistoryPage />
      <LocationSearch />
    </MemoryRouter>,
  )
}

function getLocationParams(): URLSearchParams {
  return new URLSearchParams(
    screen.getByTestId('location-search').textContent ?? '',
  )
}

function getColumnHeaders(): string[] {
  return screen
    .getAllByRole('columnheader')
    .map((header) => header.textContent?.trim() ?? '')
}

describe('StockHistoryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mocks.stockTransactions = mocks.createStockTransactions()
    mocks.stockDocuments = mocks.createStockDocuments()

    mocks.useStockTransactions.mockReturnValue(mocks.stockTransactions)
    mocks.useStockDocuments.mockReturnValue(mocks.stockDocuments)
    mocks.useProductSearch.mockReturnValue(mocks.products)
    mocks.useProduct.mockReturnValue(mocks.productDetail)
  })

  it('renders the required ledger and document columns, signed quantities, names, and links', async () => {
    const user = userEvent.setup()
    renderHistoryPage()

    expect(
      screen.getByRole('heading', { name: 'Stock history' }),
    ).toBeInTheDocument()
    expect(getColumnHeaders()).toEqual([
      'Date',
      'Document',
      'Type',
      'Product',
      'Quantity change',
      'Balance after',
      'Unit cost',
    ])
    expect(screen.getByText('-2')).toBeInTheDocument()
    expect(screen.getByText('+4')).toBeInTheDocument()
    expect(screen.getAllByText('Bluetooth Speaker')).toHaveLength(2)
    expect(screen.getByText('Mechanical Keyboard')).toBeInTheDocument()
    expect(screen.getByText('CMP-KB-099')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '#20' })).toHaveAttribute(
      'href',
      '/stock/documents/20',
    )
    for (const header of ['Quantity change', 'Balance after', 'Unit cost']) {
      expect(screen.getByRole('columnheader', { name: header })).toHaveClass(
        'text-right',
      )
    }
    expect(screen.getByText('+4').closest('td')).toHaveClass(
      'text-right',
      'tabular-nums',
    )

    await user.click(screen.getByRole('button', { name: 'Documents' }))
    expect(getColumnHeaders()).toEqual([
      'Document',
      'Type',
      'Date',
      'PO',
      'Reason / note',
      'Created by',
    ])
    expect(screen.getByRole('link', { name: 'ISS-00020' })).toHaveAttribute(
      'href',
      '/stock/documents/20',
    )
    expect(screen.getByText('INTERNAL_USE')).toBeInTheDocument()
    expect(screen.getByText('Ana Reyes')).toBeInTheDocument()
  })

  it('matches the Products filter layout and control spacing', () => {
    renderHistoryPage()

    const productControl = screen.getByRole('combobox', {
      name: 'Product',
    })
    const filterBar = productControl.closest('div.flex-col')

    expect(filterBar).toHaveClass('gap-3', 'sm:items-end')
    expect(filterBar).not.toHaveClass('gap-2')
    expect(
      screen.getByText('Product', { selector: 'label' }),
    ).toHaveClass('text-xs', 'font-medium', 'text-secondary')
    expect(productControl).toHaveClass('h-10')
    expect(screen.getByLabelText('From')).toHaveClass('mt-1', 'h-10')
  })

  it('maps URL filters to both hooks and applies changed filters while preserving unrelated parameters', async () => {
    const user = userEvent.setup()
    renderHistoryPage(
      '/stock/history?page=3&product=12&type=ISSUE&date_from=2026-12-01&date_to=2026-12-31&keep=unchanged',
    )

    const expectedFilters = {
      page: 3,
      page_size: 20,
      product: 12,
      type: 'ISSUE',
      date_from: '2026-12-01',
      date_to: '2026-12-31',
    }
    expect(mocks.useStockTransactions).toHaveBeenLastCalledWith(
      expectedFilters,
      { enabled: true },
    )
    expect(mocks.useStockDocuments).toHaveBeenLastCalledWith(
      expectedFilters,
      { enabled: false },
    )

    await user.click(screen.getByRole('combobox', { name: 'Type' }))
    await user.click(await screen.findByRole('option', { name: 'Receipt' }))

    await waitFor(() => {
      expect(getLocationParams().get('type')).toBe('RECEIPT')
      expect(getLocationParams().has('page')).toBe(false)
      expect(getLocationParams().get('keep')).toBe('unchanged')
      expect(mocks.useStockTransactions).toHaveBeenLastCalledWith(
        {
          ...expectedFilters,
          page: 1,
          type: 'RECEIPT',
        },
        { enabled: true },
      )
    })

    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2026-12-05' },
    })

    await waitFor(() => {
      expect(getLocationParams().get('date_from')).toBe('2026-12-05')
      expect(getLocationParams().get('keep')).toBe('unchanged')
      expect(mocks.useStockDocuments).toHaveBeenLastCalledWith(
        {
          ...expectedFilters,
          page: 1,
          type: 'RECEIPT',
          date_from: '2026-12-05',
        },
        { enabled: false },
      )
    })
  })

  it('paginates through the URL without dropping filters or unrelated parameters', async () => {
    const user = userEvent.setup()
    mocks.stockTransactions.data.count = 60
    renderHistoryPage(
      '/stock/history?page=1&product=12&type=ISSUE&keep=unchanged',
    )

    await user.click(screen.getByRole('button', { name: 'Next page' }))

    await waitFor(() => {
      expect(getLocationParams().get('page')).toBe('2')
      expect(getLocationParams().get('product')).toBe('12')
      expect(getLocationParams().get('type')).toBe('ISSUE')
      expect(getLocationParams().get('keep')).toBe('unchanged')
      expect(mocks.useStockTransactions).toHaveBeenLastCalledWith(
        {
          page: 2,
          page_size: 20,
          product: 12,
          type: 'ISSUE',
          date_from: undefined,
          date_to: undefined,
        },
        { enabled: true },
      )
    })
  })

  it('switches tabs without changing the URL filters or page', async () => {
    const user = userEvent.setup()
    const initialUrl =
      '?page=2&product=12&type=ISSUE&date_from=2026-12-01&keep=unchanged'
    renderHistoryPage(`/stock/history${initialUrl}`)

    await user.click(screen.getByRole('button', { name: 'Documents' }))
    expect(screen.getByRole('link', { name: 'ISS-00020' })).toBeInTheDocument()
    expect(screen.getByTestId('location-search')).toHaveTextContent(initialUrl)
    expect(mocks.useStockDocuments).toHaveBeenLastCalledWith(
      {
        page: 2,
        page_size: 20,
        product: 12,
        type: 'ISSUE',
        date_from: '2026-12-01',
        date_to: undefined,
      },
      { enabled: true },
    )
    expect(mocks.useStockTransactions).toHaveBeenLastCalledWith(
      {
        page: 2,
        page_size: 20,
        product: 12,
        type: 'ISSUE',
        date_from: '2026-12-01',
        date_to: undefined,
      },
      { enabled: false },
    )

    await user.click(screen.getByRole('button', { name: 'Ledger' }))
    expect(screen.getByText('+4')).toBeInTheDocument()
    expect(screen.getByTestId('location-search')).toHaveTextContent(initialUrl)
    expect(mocks.useStockTransactions).toHaveBeenLastCalledWith(
      {
        page: 2,
        page_size: 20,
        product: 12,
        type: 'ISSUE',
        date_from: '2026-12-01',
        date_to: undefined,
      },
      { enabled: true },
    )
    expect(mocks.useStockDocuments).toHaveBeenLastCalledWith(
      {
        page: 2,
        page_size: 20,
        product: 12,
        type: 'ISSUE',
        date_from: '2026-12-01',
        date_to: undefined,
      },
      { enabled: false },
    )
  })

  it('selects and clears a product filter via ProductPicker', async () => {
    const user = userEvent.setup()
    renderHistoryPage('/stock/history?page=2&keep=unchanged')

    await user.click(screen.getByRole('combobox', { name: 'Product' }))
    await user.click(await screen.findByRole('option', { name: /AUD-SPK-012.*Bluetooth Speaker/ }))

    await waitFor(() => {
      expect(getLocationParams().get('product')).toBe('12')
      expect(getLocationParams().has('page')).toBe(false)
      expect(getLocationParams().get('keep')).toBe('unchanged')
    })

    await user.click(screen.getByRole('button', { name: 'Clear product filter' }))

    await waitFor(() => {
      expect(getLocationParams().has('product')).toBe(false)
      expect(getLocationParams().get('keep')).toBe('unchanged')
    })
  })

  it.each(['ledger', 'documents'] as const)(
    'shows the loading state for the %s tab',
    async (tab) => {
      const user = userEvent.setup()
      const query =
        tab === 'ledger'
          ? mocks.stockTransactions
          : mocks.stockDocuments
      query.isLoading = true
      renderHistoryPage()

      if (tab === 'documents') {
        await user.click(screen.getByRole('button', { name: 'Documents' }))
      }

      expect(
        screen.getByRole('status', { name: 'Loading results' }),
      ).toBeInTheDocument()
    },
  )

  it.each(['ledger', 'documents'] as const)(
    'shows the empty state for the %s tab',
    async (tab) => {
      const user = userEvent.setup()
      const query =
        tab === 'ledger'
          ? mocks.stockTransactions
          : mocks.stockDocuments
      query.data.count = 0
      query.data.results = []
      renderHistoryPage()

      if (tab === 'documents') {
        await user.click(screen.getByRole('button', { name: 'Documents' }))
      }

      expect(
        screen.getByText(
          tab === 'ledger'
            ? 'No ledger transactions found.'
            : 'No stock documents found.',
        ),
      ).toBeInTheDocument()
    },
  )

  it.each(['ledger', 'documents'] as const)(
    'shows an error and retries the %s query',
    async (tab) => {
      const user = userEvent.setup()
      const query =
        tab === 'ledger'
          ? mocks.stockTransactions
          : mocks.stockDocuments
      query.error = new Error('Request failed')
      renderHistoryPage()

      if (tab === 'documents') {
        await user.click(screen.getByRole('button', { name: 'Documents' }))
      }

      expect(screen.getByRole('alert')).toHaveTextContent(
        tab === 'ledger'
          ? 'Stock ledger could not be loaded.'
          : 'Stock documents could not be loaded.',
      )
      await user.click(screen.getByRole('button', { name: 'Try again' }))
      expect(query.refetch).toHaveBeenCalledTimes(1)
    },
  )
})

import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/apiClient'
import { ReportsPage } from './ReportsPage'

const mocks = vi.hoisted(() => ({
  useCategories: vi.fn(),
  useStockOnHandReport: vi.fn(),
  useLowStockReport: vi.fn(),
  exportStockOnHandCsv: vi.fn(),
  exportLowStockCsv: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: {
    error: mocks.toastError,
  },
}))

vi.mock('@/features/categories/hooks', () => ({
  useCategories: mocks.useCategories,
}))

vi.mock('../api', () => ({
  exportStockOnHandCsv: mocks.exportStockOnHandCsv,
  exportLowStockCsv: mocks.exportLowStockCsv,
}))

vi.mock('../hooks', () => ({
  useStockOnHandReport: mocks.useStockOnHandReport,
  useLowStockReport: mocks.useLowStockReport,
}))

const stockRow = {
  product_id: 1,
  sku: 'PHONE-001',
  name: 'Phone One',
  category_id: 1,
  category_name: 'Phones',
  quantity_on_hand: 10,
  unit_cost: '100.00',
  stock_value: '1000.00',
  reorder_level: 5,
}

const lowStockRow = {
  product_id: 2,
  sku: 'PHONE-002',
  name: 'Phone Two',
  category_id: 1,
  category_name: 'Phones',
  quantity_on_hand: 3,
  reorder_level: 5,
  shortfall: 2,
  on_order: 4,
}

function LocationSearch() {
  const { search } = useLocation()
  return <output data-testid="location-search">{search}</output>
}

function getLocationParams(): URLSearchParams {
  return new URLSearchParams(
    screen.getByTestId('location-search').textContent ?? '',
  )
}

function renderReportsPage(initialEntry = '/reports') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ReportsPage />
      <LocationSearch />
    </MemoryRouter>,
  )
}

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useCategories.mockReturnValue({
      data: {
        results: [{ id: 1, name: 'Phones' }],
      },
      isLoading: false,
      isError: false,
    })
    mocks.useStockOnHandReport.mockReturnValue({
      data: {
        count: 1,
        next: null,
        previous: null,
        results: [stockRow],
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    mocks.useLowStockReport.mockReturnValue({
      data: {
        count: 1,
        next: null,
        previous: null,
        results: [lowStockRow],
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
  })

  it('renders both report tables with a readable primary-column hierarchy', () => {
    renderReportsPage()

    expect(screen.getByRole('heading', { name: 'Reports' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Stock on hand' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Low stock' })).toBeInTheDocument()
    expect(screen.getByText('PHONE-001')).toBeInTheDocument()
    expect(screen.getByText('PHONE-002')).toBeInTheDocument()

    const tables = screen.getAllByRole('table', { name: 'Data results' })
    expect(within(tables[0]).getAllByRole('columnheader').map((header) =>
      header.textContent?.trim(),
    )).toEqual([
      'Product / SKU',
      'On hand',
      'Category',
      'Unit cost',
      'Stock value',
      'Reorder level',
    ])
    expect(within(tables[1]).getAllByRole('columnheader').map((header) =>
      header.textContent?.trim(),
    )).toEqual([
      'Product / SKU',
      'On hand',
      'Reorder level',
      'Shortfall',
      'On order',
      'Category',
    ])
  })

  it('formats unit cost and stock value as USD', () => {
    renderReportsPage()

    expect(screen.getByText('$100.00')).toBeInTheDocument()
    expect(screen.getByText('$1,000.00')).toBeInTheDocument()
  })

  it('passes the selected category to both reports and preserves URL parameters', async () => {
    const user = userEvent.setup()
    renderReportsPage('/reports?stock_page=3&low_stock_page=2&keep=yes')

    await user.selectOptions(screen.getByLabelText('Category'), '1')

    expect(mocks.useStockOnHandReport).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      categoryId: 1,
    })
    expect(mocks.useLowStockReport).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      categoryId: 1,
    })
    expect(getLocationParams().get('keep')).toBe('yes')
    expect(getLocationParams().get('category')).toBe('1')
    expect(getLocationParams().get('stock_page')).toBe('1')
    expect(getLocationParams().get('low_stock_page')).toBe('1')
  })

  it('shows report empty states', () => {
    mocks.useStockOnHandReport.mockReturnValue({
      data: { count: 0, next: null, previous: null, results: [] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    mocks.useLowStockReport.mockReturnValue({
      data: { count: 0, next: null, previous: null, results: [] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    renderReportsPage()

    expect(screen.getByText('No stock-on-hand rows found.')).toBeInTheDocument()
    expect(screen.getByText('No low-stock rows found.')).toBeInTheDocument()
  })

  it('shows report error states and retries each report independently', async () => {
    const user = userEvent.setup()
    const stockRefetch = vi.fn()
    const lowStockRefetch = vi.fn()
    mocks.useStockOnHandReport.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('failed'),
      refetch: stockRefetch,
    })
    mocks.useLowStockReport.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('failed'),
      refetch: lowStockRefetch,
    })

    renderReportsPage()

    expect(screen.getByText('Stock-on-hand report could not be loaded.')).toBeInTheDocument()
    expect(screen.getByText('Low-stock report could not be loaded.')).toBeInTheDocument()

    const retryButtons = screen.getAllByRole('button', { name: 'Try again' })
    await user.click(retryButtons[0])
    await user.click(retryButtons[1])

    expect(stockRefetch).toHaveBeenCalledTimes(1)
    expect(lowStockRefetch).toHaveBeenCalledTimes(1)
  })

  it('shows loading states for both reports', () => {
    mocks.useStockOnHandReport.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    })
    mocks.useLowStockReport.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    })

    renderReportsPage()

    expect(screen.getAllByRole('status', { name: 'Loading results' })).toHaveLength(2)
  })

  it('uses fallback pages for invalid URL values and ignores invalid categories', () => {
    renderReportsPage('/reports?category=abc&stock_page=0&low_stock_page=-2')

    expect(mocks.useStockOnHandReport).toHaveBeenCalledWith({
      page: 1,
      pageSize: 20,
      categoryId: undefined,
    })
    expect(mocks.useLowStockReport).toHaveBeenCalledWith({
      page: 1,
      pageSize: 20,
      categoryId: undefined,
    })
  })

  it('keeps stock and low-stock pagination independent', async () => {
    const user = userEvent.setup()
    mocks.useStockOnHandReport.mockReturnValue({
      data: {
        count: 41,
        next: '/api/v1/reports/stock-on-hand/?page=3',
        previous: '/api/v1/reports/stock-on-hand/?page=1',
        results: [stockRow],
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    mocks.useLowStockReport.mockReturnValue({
      data: {
        count: 61,
        next: '/api/v1/reports/low-stock/?page=4',
        previous: '/api/v1/reports/low-stock/?page=2',
        results: [lowStockRow],
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    renderReportsPage('/reports?stock_page=2&low_stock_page=3')

    const nextButtons = screen.getAllByRole('button', { name: 'Next page' })
    await user.click(nextButtons[0])

    expect(getLocationParams().get('stock_page')).toBe('3')
    expect(getLocationParams().get('low_stock_page')).toBe('3')

    await user.click(screen.getAllByRole('button', { name: 'Next page' })[1])
    expect(getLocationParams().get('stock_page')).toBe('3')
    expect(getLocationParams().get('low_stock_page')).toBe('4')
  })

  it('keeps the page layout responsive and category control usable on narrow screens', () => {
    renderReportsPage()

    const categoryLabel = screen.getByText('Category', { selector: 'label' })
    const categoryControl = screen.getByLabelText('Category')
    expect(categoryLabel).toBeInTheDocument()
    expect(categoryControl.closest('div')).toHaveClass('w-full')
    expect(categoryControl).toHaveClass('w-full')

    const sections = screen.getAllByRole('heading', { level: 2 })
    expect(sections).toHaveLength(2)
  })

  it('exports both reports with and without the active category filter', async () => {
    const user = userEvent.setup()
    mocks.exportStockOnHandCsv.mockResolvedValue(undefined)
    mocks.exportLowStockCsv.mockResolvedValue(undefined)

    const view = renderReportsPage('/reports')
    await user.click(screen.getByRole('button', { name: 'Export stock on hand CSV' }))
    await user.click(screen.getByRole('button', { name: 'Export low stock CSV' }))

    expect(mocks.exportStockOnHandCsv).toHaveBeenCalledWith(undefined)
    expect(mocks.exportLowStockCsv).toHaveBeenCalledWith(undefined)
    view.unmount()

    renderReportsPage('/reports?category=1')
    await user.click(screen.getByRole('button', { name: 'Export stock on hand CSV' }))
    await user.click(screen.getByRole('button', { name: 'Export low stock CSV' }))

    expect(mocks.exportStockOnHandCsv).toHaveBeenCalledWith(1)
    expect(mocks.exportLowStockCsv).toHaveBeenCalledWith(1)
  })

  it('disables the export button while downloading and allows the other export', async () => {
    const user = userEvent.setup()
    let resolveExport!: () => void
    mocks.exportStockOnHandCsv.mockImplementation(
      () => new Promise<void>((resolve) => { resolveExport = resolve }),
    )
    mocks.exportLowStockCsv.mockResolvedValue(undefined)

    renderReportsPage()
    const stockBtn = screen.getByRole('button', { name: 'Export stock on hand CSV' })
    const lowStockBtn = screen.getByRole('button', { name: 'Export low stock CSV' })

    await user.click(stockBtn)
    expect(stockBtn).toBeDisabled()
    expect(lowStockBtn).not.toBeDisabled()

    resolveExport()
    expect(await screen.findByRole('button', { name: 'Export stock on hand CSV' })).not.toBeDisabled()
  })

  it('shows an error toast when CSV export fails', async () => {
    const user = userEvent.setup()
    mocks.exportStockOnHandCsv.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'Invalid category filter.',
        details: {},
        status: 400,
      }),
    )
    mocks.exportLowStockCsv.mockRejectedValue(new Error('network'))

    renderReportsPage()
    await user.click(screen.getByRole('button', { name: 'Export stock on hand CSV' }))
    await user.click(screen.getByRole('button', { name: 'Export low stock CSV' }))

    expect(mocks.toastError).toHaveBeenCalledWith('Invalid category filter.')
    expect(mocks.toastError).toHaveBeenCalledWith('Report CSV could not be exported.')
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReportsPage } from './ReportsPage'

const mocks = vi.hoisted(() => ({
  useCategories: vi.fn(),
  useStockOnHandReport: vi.fn(),
  useLowStockReport: vi.fn(),
}))

vi.mock('@/features/categories/hooks', () => ({
  useCategories: mocks.useCategories,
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
    })
  })

  it('renders both reports and their rows', () => {
    render(
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Reports' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Stock on hand' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Low stock' })).toBeInTheDocument()
    expect(screen.getByText('PHONE-001')).toBeInTheDocument()
    expect(screen.getByText('PHONE-002')).toBeInTheDocument()
  })

  it('passes the selected category to both reports', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/reports']}>
        <ReportsPage />
      </MemoryRouter>,
    )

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
  })

  it('shows report empty states', () => {
    mocks.useStockOnHandReport.mockReturnValue({
      data: { count: 0, next: null, previous: null, results: [] },
      isLoading: false,
      error: null,
    })
    mocks.useLowStockReport.mockReturnValue({
      data: { count: 0, next: null, previous: null, results: [] },
      isLoading: false,
      error: null,
    })

    render(
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('No stock-on-hand rows found.')).toBeInTheDocument()
    expect(screen.getByText('No low-stock rows found.')).toBeInTheDocument()
  })

  it('shows report error states', () => {
    mocks.useStockOnHandReport.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('failed'),
    })
    mocks.useLowStockReport.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('failed'),
    })

    render(
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Stock-on-hand report could not be loaded.')).toBeInTheDocument()
    expect(screen.getByText('Low-stock report could not be loaded.')).toBeInTheDocument()
  })
})

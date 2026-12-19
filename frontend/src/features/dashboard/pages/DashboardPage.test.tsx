import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from './DashboardPage'

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useDashboardSummary: vi.fn(),
  useDashboardMovement: vi.fn(),
  useDashboardValueByCategory: vi.fn(),
  useDashboardLowStock: vi.fn(),
  useDashboardOpenPurchaseOrders: vi.fn(),
  useDashboardRecentActivity: vi.fn(),
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: mocks.useAuth,
}))

vi.mock('@/features/dashboard/hooks', () => ({
  useDashboardSummary: mocks.useDashboardSummary,
  useDashboardMovement: mocks.useDashboardMovement,
  useDashboardValueByCategory: mocks.useDashboardValueByCategory,
  useDashboardLowStock: mocks.useDashboardLowStock,
  useDashboardOpenPurchaseOrders: mocks.useDashboardOpenPurchaseOrders,
  useDashboardRecentActivity: mocks.useDashboardRecentActivity,
}))

const summary = {
  period_days: 30,
  stock_value: { cost: '1250.00', retail: '1800.00' },
  low_stock_count: 4,
  out_of_stock_count: 2,
  open_purchase_orders: { count: 3, outstanding_value: '640.00' },
  losses: { amount: '75.00' },
  alert_counts: {
    out_of_stock: 2,
    overdue_purchase_orders: 1,
  },
}

const movement = {
  period_days: 30,
  bucket: 'day',
  buckets: [
    { date: '2026-01-05', units_in: 12, units_out: 5 },
    { date: '2026-01-06', units_in: 3, units_out: 0 },
  ],
}

const categoryValues = [
  { category_id: 1, category_name: 'Phones', value: '1150.00' },
  { category_id: 2, category_name: 'Accessories', value: '200.00' },
]

const lowStockRows = [
  {
    product_id: 4,
    sku: 'PHONE-001',
    name: 'Example Phone',
    quantity_on_hand: 2,
    reorder_level: 5,
    shortfall: 3,
    on_order: 6,
  },
]

const openPurchaseOrders = [
  {
    id: 8,
    po_number: 'PO-000008',
    status: 'PARTIALLY_RECEIVED',
    supplier_name: 'Example Supplier',
    expected_date: '2026-01-10',
    is_overdue: true,
    outstanding_quantity: 12,
    outstanding_value: '240.00',
  },
]

const recentActivity = [
  {
    id: 20,
    doc_number: 'RCV-000020',
    doc_type: 'RECEIPT',
    reason_code: null,
    units: 10,
    created_by: 'admin',
    created_at: '2026-01-10T08:30:00Z',
  },
]

function queryResult(data: unknown, overrides = {}) {
  return {
    data,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    ...overrides,
  }
}

function renderPage(
  role: 'admin' | 'storekeeper',
  queryOverrides: Record<string, unknown> = {},
) {
  mocks.useAuth.mockReturnValue({
    role,
    user: { username: 'test', full_name: 'Test User' },
  })
  mocks.useDashboardSummary.mockReturnValue(
    queryOverrides.summary ?? queryResult(summary),
  )
  mocks.useDashboardMovement.mockReturnValue(
    queryOverrides.movement ?? queryResult(movement),
  )
  mocks.useDashboardValueByCategory.mockReturnValue(
    queryOverrides.categoryValues ?? queryResult(categoryValues),
  )
  mocks.useDashboardLowStock.mockReturnValue(
    queryOverrides.lowStock ?? queryResult(lowStockRows),
  )
  mocks.useDashboardOpenPurchaseOrders.mockReturnValue(
    queryOverrides.openPurchaseOrders ?? queryResult(openPurchaseOrders),
  )
  mocks.useDashboardRecentActivity.mockReturnValue(
    queryOverrides.recentActivity ?? queryResult(recentActivity),
  )

  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders real inventory KPIs, alert links, and admin actions', () => {
    renderPage('admin')

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(
      screen.getByRole('group', {
        name: 'Inventory key performance indicators',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Inventory health and warehouse activity at a glance.'),
    ).toBeInTheDocument()
    expect(screen.getByText('$1250.00')).toBeInTheDocument()
    expect(screen.getByText('Retail value: $1800.00')).toBeInTheDocument()
    expect(
      within(
        screen.getAllByRole('heading', { name: 'Low-stock products' })[0]
          .closest('article')!,
      ).getByText('4'),
    ).toBeInTheDocument()
    expect(
      within(
        screen.getByRole('heading', { name: 'Out-of-stock products' })
          .closest('article')!,
      ).getByText('2'),
    ).toBeInTheDocument()
    expect(
      within(
        screen.getAllByRole('heading', { name: 'Open purchase orders' })[0]
          .closest('article')!,
      ).getByText('3'),
    ).toBeInTheDocument()
    expect(screen.getByText('$640.00 outstanding')).toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: 'View products' }),
    ).toHaveAttribute('href', '/products?low_stock=true')
    expect(
      screen.getByRole('link', { name: '1 overdue purchase order' }),
    ).toHaveAttribute('href', '/purchase-orders')
    expect(
      screen.queryByRole('link', { name: /out-of-stock products/i }),
    ).not.toBeInTheDocument()

    expect(screen.getByRole('link', { name: 'Receive stock' })).toHaveAttribute(
      'href',
      '/purchase-orders',
    )
    expect(screen.getByRole('link', { name: 'Issue stock' })).toHaveAttribute(
      'href',
      '/stock/issue',
    )
    expect(screen.getByRole('link', { name: 'New Purchase Order' })).toHaveAttribute(
      'href',
      '/purchase-orders/new',
    )
    expect(screen.getByRole('button', { name: 'Adjust Stock' })).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Add Product' })).toHaveAttribute(
      'href',
      '/products/new',
    )
  })

  it('renders chart series, table details, and recent activity from API data', () => {
    renderPage('admin')

    expect(
      screen.getByRole('img', {
        name: /stock movement for the last 30 days/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('group', { name: 'Stock movement period' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Units received')).toBeInTheDocument()
    expect(screen.getByText('Units issued')).toBeInTheDocument()
    expect(screen.getByText('Phones')).toBeInTheDocument()
    expect(screen.getByText('$1150.00')).toBeInTheDocument()

    const lowStockTable = screen.getByRole('table', {
      name: 'Low-stock products',
    })
    expect(within(lowStockTable).getByText('PHONE-001')).toBeInTheDocument()
    expect(within(lowStockTable).getByText('Example Phone')).toHaveAttribute(
      'href',
      '/products/4',
    )
    expect(within(lowStockTable).getByText('Example Phone')).toHaveClass(
      'focus-visible:outline-2',
    )
    expect(within(lowStockTable).getByText('3')).toBeInTheDocument()
    expect(within(lowStockTable).getByText('6')).toBeInTheDocument()

    const purchaseOrderTable = screen.getByRole('table', {
      name: 'Open purchase orders',
    })
    expect(
      within(purchaseOrderTable).getByText('PO-000008'),
    ).toHaveAttribute('href', '/purchase-orders/8')
    expect(
      within(purchaseOrderTable).getByText('Example Supplier'),
    ).toBeInTheDocument()
    expect(
      within(purchaseOrderTable).getByText('Partially Received'),
    ).toBeInTheDocument()
    expect(within(purchaseOrderTable).getByText('Overdue')).toBeInTheDocument()
    expect(
      within(purchaseOrderTable).getByText('Jan 10, 2026'),
    ).toBeInTheDocument()
    expect(
      within(purchaseOrderTable).getByText('$240.00'),
    ).toBeInTheDocument()

    const activityTable = screen.getByRole('table', {
      name: 'Recent inventory activity',
    })
    expect(
      within(activityTable).getByText('RCV-000020'),
    ).toHaveAttribute('href', '/stock/documents/20')
    expect(within(activityTable).getByText('admin')).toBeInTheDocument()
    expect(within(activityTable).getByText('10')).toBeInTheDocument()
  })

  it('shows only shared actions to storekeepers', () => {
    renderPage('storekeeper')

    expect(screen.getByRole('link', { name: 'Receive stock' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Issue stock' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'New Purchase Order' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Adjust Stock' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Add Product' })).not.toBeInTheDocument()
  })

  it('updates the selected period and exposes aria-pressed', async () => {
    const user = userEvent.setup()
    renderPage('admin')
    mocks.useDashboardMovement.mockImplementation((selectedPeriod: number) =>
      queryResult(
        selectedPeriod === 90
          ? {
              ...movement,
              period_days: 90,
              buckets: [
                { week_start: '2026-01-05', units_in: 12, units_out: 5 },
              ],
            }
          : movement,
      ),
    )

    await user.click(screen.getByRole('button', { name: '90 days' }))

    expect(mocks.useDashboardSummary).toHaveBeenLastCalledWith(30)
    expect(mocks.useDashboardMovement).toHaveBeenLastCalledWith(90)
    expect(
      screen.getByRole('img', {
        name: /stock movement for the last 90 days/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '90 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('keeps dashboard content and actions visible while summary data loads', () => {
    renderPage('admin', {
      summary: queryResult(undefined, { isLoading: true }),
    })

    expect(
      screen.getByRole('status', { name: 'Loading Inventory cost value' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Receive stock' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '30 days' }),
    ).toBeInTheDocument()
  })

  it('marks unavailable summary values and retries the summary request on error', async () => {
    const user = userEvent.setup()
    const summaryRetry = vi.fn()
    renderPage('admin', {
      summary: queryResult(undefined, {
        isError: true,
        refetch: summaryRetry,
      }),
    })

    expect(
      screen.getByText('Dashboard summary unavailable.'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Unavailable')).toHaveLength(4)
    await user.click(screen.getByRole('button', { name: 'Retry summary' }))
    expect(summaryRetry).toHaveBeenCalledOnce()
  })

  it('keeps summary actions and other widgets available when one widget fails', async () => {
    const movementRetry = vi.fn()
    const user = userEvent.setup()
    renderPage('admin', {
      movement: {
        ...queryResult(undefined, {
          isError: true,
          refetch: movementRetry,
        }),
      },
    })

    expect(
      screen.getByText('Stock movement could not be loaded.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Example Phone')).toBeInTheDocument()
    expect(screen.getByText('Inventory health and warehouse activity at a glance.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '30 days' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Receive stock' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(movementRetry).toHaveBeenCalledOnce()
  })

  it('shows an empty state for an empty widget without inventing chart data', () => {
    renderPage('admin', {
      categoryValues: queryResult([]),
      movement: queryResult({ ...movement, buckets: [] }),
    })

    expect(
      screen.getByText('No inventory value by category.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'No stock movement has been recorded for this period.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText('Revenue')).not.toBeInTheDocument()
    expect(screen.queryByText('Profit')).not.toBeInTheDocument()
  })
})

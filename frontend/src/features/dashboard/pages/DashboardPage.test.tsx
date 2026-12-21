import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
  {
    product_id: 9,
    sku: 'PHONE-000',
    name: 'Out of Stock Phone',
    quantity_on_hand: 0,
    reorder_level: 5,
    shortfall: 5,
    on_order: 0,
  },
  {
    product_id: 6,
    sku: 'CABLE-001',
    name: 'Low Stock Cable',
    quantity_on_hand: 1,
    reorder_level: 5,
    shortfall: 4,
    on_order: 0,
  },
  {
    product_id: 7,
    sku: 'AABLE-001',
    name: 'Same Shortfall A',
    quantity_on_hand: 1,
    reorder_level: 5,
    shortfall: 4,
    on_order: 2,
  },
]

const openPurchaseOrders = [
  {
    id: 8,
    po_number: 'PO-000008',
    status: 'PARTIALLY_RECEIVED',
    supplier_name: 'Example Supplier',
    expected_date: '2026-01-04',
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
    product_name: 'Phone One',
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
  it('puts attention and existing next-step links before operational details', () => {
    renderPage('admin')

    expect(
      screen.queryByRole('heading', { name: 'New to this dashboard? Start here' }),
    ).not.toBeInTheDocument()

    const attention = screen.getByLabelText('Inventory attention summary')
    const kpis = screen.getByRole('group', {
      name: 'Inventory key performance indicators',
    })
    const needsReorder = screen.getByRole('region', { name: 'Needs reorder' })

    expect(
      attention.compareDocumentPosition(kpis) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      kpis.compareDocumentPosition(needsReorder) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(attention.querySelectorAll('a').length).toBeGreaterThan(0)
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders real inventory KPIs and alert links', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-10T12:00:00Z'))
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
    const kpiGroup = screen.getByRole('group', {
      name: 'Inventory key performance indicators',
    })
    const kpiLinks = within(kpiGroup).getAllByRole('link')
    expect(kpiLinks).toHaveLength(4)
    expect(kpiLinks[0]).toHaveTextContent('Out of stock')
    expect(kpiLinks[1]).toHaveTextContent('Low stock')
    expect(kpiLinks[2]).toHaveTextContent('Open purchase orders')
    expect(kpiLinks[3]).toHaveTextContent('Inventory value')

    const outOfStockCard = kpiLinks[0]
    const lowStockCard = kpiLinks[1]
    const openPurchaseOrdersCard = kpiLinks[2]
    const inventoryValueCard = kpiLinks[3]

    expect(outOfStockCard).toHaveAttribute(
      'href',
      '/products?out_of_stock=true',
    )
    expect(outOfStockCard.querySelector('article')).toHaveClass(
      'border-t-out-of-stock',
    )
    expect(outOfStockCard).toHaveTextContent('2')
    expect(outOfStockCard).toHaveTextContent('needs reorder')

    expect(lowStockCard).toHaveAttribute('href', '/products?low_stock=true')
    expect(lowStockCard.querySelector('article')).toHaveClass(
      'border-t-low-stock',
    )
    expect(lowStockCard).toHaveTextContent('4')
    expect(lowStockCard).toHaveTextContent('at or below reorder level')

    expect(openPurchaseOrdersCard).toHaveAttribute(
      'href',
      '/purchase-orders',
    )
    expect(openPurchaseOrdersCard).toHaveTextContent('3')
    expect(openPurchaseOrdersCard).toHaveTextContent('$640.00 outstanding')
    expect(
      within(openPurchaseOrdersCard).getByText('1 overdue'),
    ).toBeInTheDocument()
    expect(
      within(openPurchaseOrdersCard).getByRole('progressbar', {
        name: '1 of 3 overdue purchase orders',
      }),
    ).toHaveAttribute('aria-valuenow', '1')
    expect(
      within(openPurchaseOrdersCard).getByRole('progressbar', {
        name: '1 of 3 overdue purchase orders',
      }),
    ).toHaveAttribute('aria-valuemax', '3')

    expect(inventoryValueCard).toHaveAttribute('href', '/products')
    expect(inventoryValueCard).toHaveTextContent('$1,250')
    expect(inventoryValueCard).toHaveTextContent('retail $1,800')
    expect(inventoryValueCard).not.toHaveTextContent('$1,250.00')
    expect(inventoryValueCard).not.toHaveTextContent('retail $1,800.00')
    expect(
      within(outOfStockCard).queryByRole('progressbar'),
    ).not.toBeInTheDocument()
    expect(
      within(lowStockCard).queryByRole('progressbar'),
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: '2 out of stock' }),
    ).toHaveAttribute('href', '/products?out_of_stock=true')
    expect(
      screen.getByRole('link', { name: '4 low stock' }),
    ).toHaveAttribute('href', '/products?low_stock=true')
    expect(
      screen.getByRole('link', {
        name: 'PO-000008 6 days overdue',
      }),
    ).toHaveAttribute('href', '/purchase-orders/8')
    expect(screen.queryByText('Needs attention')).not.toBeInTheDocument()

  })

  it('groups admin actions and separates the light period selector', async () => {
    const user = userEvent.setup()
    renderPage('admin')

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(
      screen.getByText('Inventory health and warehouse activity at a glance.'),
    ).toBeInTheDocument()

    const newPurchaseOrder = screen.getByRole('link', {
      name: 'New purchase order',
    })
    expect(newPurchaseOrder).toHaveAttribute('href', '/purchase-orders/new')
    expect(newPurchaseOrder).toHaveClass('bg-primary', 'text-white')
    expect(
      screen.getAllByRole('link', { name: 'New purchase order' }),
    ).toHaveLength(1)

    const addProduct = screen.getByRole('link', { name: 'Add product' })
    expect(addProduct).toHaveAttribute('href', '/products/new')
    expect(addProduct).toHaveClass('bg-surface', 'border')
    expect(addProduct).not.toHaveClass('bg-primary')

    const stockActions = screen.getByRole('button', { name: 'Stock actions' })
    expect(stockActions).toHaveAttribute('aria-expanded', 'false')
    stockActions.focus()
    await user.keyboard('{Enter}')
    expect(stockActions).toHaveAttribute('aria-expanded', 'true')

    expect(
      screen.getByRole('link', { name: 'Receive stock' }),
    ).toHaveAttribute('href', '/purchase-orders')
    expect(screen.getByRole('link', { name: 'Issue stock' })).toHaveAttribute(
      'href',
      '/stock/issue',
    )
    const adjustStock = screen.getByRole('link', { name: 'Adjust stock' })
    expect(adjustStock).toHaveAttribute('href', '/stock/adjust')

    const periodGroup = screen.getByRole('group', {
      name: 'Stock movement period',
    })
    const selectedPeriod = within(periodGroup).getByRole('button', {
      name: '30 days',
    })
    expect(selectedPeriod).toHaveAttribute('aria-pressed', 'true')
    expect(selectedPeriod).toHaveClass('bg-surface', 'text-foreground')
    expect(selectedPeriod).not.toHaveClass('bg-primary')
  })

  it('renders chart series, unified reorder details, and recent activity from API data', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-10T12:00:00Z'))
    renderPage('admin')

    expect(
      screen.getByRole('img', {
        name: /stock movement trend for the last 30 days/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('group', { name: 'Stock movement period' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Units received')).toBeInTheDocument()
    expect(screen.getByText('Units issued')).toBeInTheDocument()
    expect(screen.getByText('Phones')).toBeInTheDocument()
    expect(screen.getByText('$1150.00')).toBeInTheDocument()

    const reorderTable = screen.getByRole('table', {
      name: 'Needs reorder',
    })
    const reorderRows = within(reorderTable).getAllByRole('row').slice(1)
    expect(reorderRows[0]).toHaveTextContent('PHONE-000')
    expect(reorderRows[1]).toHaveTextContent('AABLE-001')
    expect(reorderRows[2]).toHaveTextContent('CABLE-001')
    expect(reorderRows[3]).toHaveTextContent('PHONE-001')

    expect(within(reorderRows[0]).getByText('out of stock')).toHaveClass(
      'text-out-of-stock',
    )
    expect(within(reorderRows[1]).getByText('low')).toHaveClass(
      'text-low-stock',
    )
    expect(within(reorderRows[0]).getAllByRole('cell')[4]).toHaveTextContent(
      'not ordered',
    )
    expect(within(reorderRows[0]).getByRole('link', { name: 'View' }))
      .toHaveAttribute('href', '/products/9')

    expect(within(reorderTable).getByText('PHONE-001')).toBeInTheDocument()
    expect(within(reorderTable).getByText('Example Phone')).toHaveAttribute(
      'href',
      '/products/4',
    )
    expect(within(reorderTable).getByText('Example Phone')).toHaveClass(
      'focus-visible:outline-2',
    )
    expect(within(reorderTable).getByText('3')).toBeInTheDocument()
    expect(within(reorderTable).getByText('6')).toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: 'View all out of stock' }),
    ).toHaveAttribute('href', '/products?out_of_stock=true')
    expect(
      screen.getByRole('link', { name: 'View all low stock' }),
    ).toHaveAttribute('href', '/products?low_stock=true')

    const kpiGroup = screen.getByRole('group', {
      name: 'Inventory key performance indicators',
    })
    const chartLayout = screen.getByTestId('dashboard-chart-layout')
    const tableLayout = screen.getByTestId('needs-reorder-layout')
    const movementSection = screen
      .getByRole('heading', { name: 'Stock movement' })
      .closest('section')
    const categorySection = screen
      .getByRole('heading', { name: 'Inventory value by category' })
      .closest('section')
    const reorderSection = screen
      .getByRole('heading', { name: 'Needs reorder' })
      .closest('section')
    const openPurchaseOrdersSection = screen
      .getAllByRole('heading', { name: 'Open purchase orders' })[1]
      .closest('section')
    const recentActivitySection = screen
      .getByRole('heading', { name: 'Recent inventory activity' })
      .closest('section')
    expect(kpiGroup.nextElementSibling).toBe(chartLayout)
    expect(chartLayout?.nextElementSibling).toBe(tableLayout)
    expect(tableLayout).toHaveClass('grid-cols-1', 'xl:grid-cols-2')
    expect(tableLayout?.children[0]).toBe(reorderSection)
    expect(tableLayout?.children[1]).toBe(openPurchaseOrdersSection)
    expect(chartLayout).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'xl:grid-cols-12')
    expect(chartLayout.children[0]).toBe(movementSection)
    expect(chartLayout.children[1]).toBe(categorySection)
    expect(movementSection).toHaveClass('md:col-span-2', 'xl:col-span-8')
    expect(categorySection).toHaveClass('md:col-span-2', 'xl:col-span-4')
    expect(chartLayout?.nextElementSibling).toBe(tableLayout)
    expect(tableLayout?.nextElementSibling).toBe(recentActivitySection)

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
    expect(
      within(purchaseOrderTable).getByText('6 days overdue'),
    ).toBeInTheDocument()
    expect(
      within(purchaseOrderTable).getByText('Jan 4, 2026'),
    ).toBeInTheDocument()
    expect(
      within(purchaseOrderTable).getByText('$240.00'),
    ).toBeInTheDocument()
    expect(
      within(purchaseOrderTable).getByRole('link', { name: 'Receive' }),
    ).toHaveAttribute('href', '/purchase-orders/8/receive')

    const activityList = screen.getByRole('list', {
      name: 'Recent inventory activity',
    })
    expect(
      within(activityList).getByText('RCV-000020'),
    ).toHaveAttribute('href', '/stock/documents/20')
    expect(within(activityList).getByText('admin')).toBeInTheDocument()
    expect(within(activityList).getByText('+10')).toBeInTheDocument()
  })

  it('shows only shared stock actions to storekeepers', async () => {
    const user = userEvent.setup()
    renderPage('storekeeper')

    const stockActions = screen.getByRole('button', { name: 'Stock actions' })
    await user.click(stockActions)
    expect(stockActions).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Receive stock' })).toHaveAttribute(
      'href',
      '/purchase-orders',
    )
    expect(screen.getByRole('link', { name: 'Issue stock' })).toHaveAttribute(
      'href',
      '/stock/issue',
    )
    expect(
      screen.queryByRole('link', { name: 'New purchase order' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Adjust stock' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Add product' })).not.toBeInTheDocument()

    const reorderTable = screen.getByRole('table', { name: 'Needs reorder' })
    const outOfStockRow = within(reorderTable)
      .getAllByRole('row')
      .find((row) => row.textContent?.includes('PHONE-000'))
    expect(outOfStockRow).toBeDefined()
    expect(
      within(outOfStockRow!).getByRole('link', { name: 'View' }),
    ).toHaveAttribute('href', '/products/9')

    const purchaseOrderTable = screen.getByRole('table', {
      name: 'Open purchase orders',
    })
    expect(
      within(purchaseOrderTable).getByRole('link', { name: 'Receive' }),
    ).toHaveAttribute('href', '/purchase-orders/8/receive')
  })

  it('links recent activity to stock history and renders its empty state', () => {
    renderPage('admin', {
      recentActivity: queryResult([]),
    })

    expect(
      screen.getByRole('link', { name: 'View all' }),
    ).toHaveAttribute('href', '/stock/history')
    expect(
      screen.getByText('No inventory activity has been recorded.'),
    ).toBeInTheDocument()
  })

  it('shows a calm all-clear state when nothing needs attention', () => {
    renderPage('admin', {
      summary: queryResult({
        ...summary,
        low_stock_count: 0,
        out_of_stock_count: 0,
        alert_counts: {
          out_of_stock: 0,
          overdue_purchase_orders: 0,
        },
      }),
      openPurchaseOrders: queryResult([]),
    })

    expect(
      screen.getByText('All stocked, no overdue POs'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: '2 out of stock' }),
    ).not.toBeInTheDocument()

    const kpiGroup = screen.getByRole('group', {
      name: 'Inventory key performance indicators',
    })
    const outOfStockCard = within(kpiGroup).getByRole('link', {
      name: /Out of stock/,
    })
    const lowStockCard = within(kpiGroup).getByRole('link', {
      name: /Low stock/,
    })
    const openPurchaseOrdersCard = within(kpiGroup).getByRole('link', {
      name: /Open purchase orders/,
    })

    expect(outOfStockCard.querySelector('article')).toHaveClass(
      'border-t-in-stock',
    )
    expect(outOfStockCard).toHaveTextContent('All stocked')
    expect(outOfStockCard.querySelector('article')).not.toHaveClass(
      'border-t-out-of-stock',
    )
    expect(lowStockCard.querySelector('article')).toHaveClass(
      'border-t-in-stock',
    )
    expect(lowStockCard).toHaveTextContent('All stocked')
    expect(lowStockCard.querySelector('article')).not.toHaveClass(
      'border-amber-200',
    )
    expect(
      within(openPurchaseOrdersCard).getByText('0 of 3 overdue'),
    ).toBeInTheDocument()
    expect(
      within(openPurchaseOrdersCard).getByRole('progressbar', {
        name: '0 of 3 overdue purchase orders',
      }),
    ).toHaveAttribute('aria-valuenow', '0')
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
        name: /stock movement trend for the last 90 days/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '90 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      mocks.useDashboardValueByCategory.mock.calls.every(
        (call) => call.length === 0,
      ),
    ).toBe(true)
    expect(
      mocks.useDashboardLowStock.mock.calls.every(
        (call) => call.length === 0,
      ),
    ).toBe(true)
    expect(
      mocks.useDashboardOpenPurchaseOrders.mock.calls.every(
        (call) => call.length === 0,
      ),
    ).toBe(true)
    expect(
      mocks.useDashboardRecentActivity.mock.calls.every(
        (call) => call.length === 0,
      ),
    ).toBe(true)
  })

  it('places all four chart panels before complete low-stock and open-PO tables', () => {
    const manyLowStockRows = Array.from({ length: 7 }, (_, index) => ({
      ...lowStockRows[0],
      product_id: 100 + index,
      sku: `REORDER-${index + 1}`,
      name: `Expanded low stock ${index + 1}`,
      quantity_on_hand: index === 0 ? 0 : 1,
      shortfall: index === 0 ? 5 : 4,
    }))
    const manyPurchaseOrders = Array.from({ length: 7 }, (_, index) => ({
      ...openPurchaseOrders[0],
      id: 100 + index,
      po_number: `PO-${String(index + 1).padStart(6, '0')}`,
      expected_date: '2026-01-12',
      is_overdue: false,
      outstanding_value: '100.00',
    }))

    renderPage('admin', {
      lowStock: queryResult(manyLowStockRows),
      openPurchaseOrders: queryResult(manyPurchaseOrders),
    })

    const chartLayout = screen.getByTestId('dashboard-chart-layout')
    const movementSection = within(chartLayout).getByRole('region', {
      name: 'Stock movement',
    })
    const categorySection = within(chartLayout).getByRole('region', {
      name: 'Inventory value by category',
    })
    const lowStockSection = within(chartLayout).getByRole('region', {
      name: 'Low-stock gap',
    })
    const purchaseOrderChartSection = within(chartLayout).getByRole('region', {
      name: 'Open PO commitment',
    })
    const needsReorderSection = screen.getByRole('region', {
      name: 'Needs reorder',
    })
    const openPurchaseOrdersSection = screen.getByRole('region', {
      name: 'Open purchase orders',
    })

    expect(
      movementSection.compareDocumentPosition(categorySection) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      categorySection.compareDocumentPosition(lowStockSection) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      lowStockSection.compareDocumentPosition(purchaseOrderChartSection) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      purchaseOrderChartSection.compareDocumentPosition(needsReorderSection) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      needsReorderSection.compareDocumentPosition(openPurchaseOrdersSection) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    const needsReorderTable = within(needsReorderSection).getByRole('table', {
      name: 'Needs reorder',
    })
    expect(
      within(needsReorderTable).getAllByRole('row').slice(1),
    ).toHaveLength(7)
    expect(
      within(screen.getByRole('list', { name: 'Low-stock chart details' }))
        .getAllByRole('listitem'),
    ).toHaveLength(6)

    const purchaseOrderTable = within(openPurchaseOrdersSection).getByRole(
      'table',
      { name: 'Open purchase orders' },
    )
    expect(
      within(purchaseOrderTable).getAllByRole('row').slice(1),
    ).toHaveLength(7)
    expect(
      within(
        screen.getByRole('list', {
          name: 'Open purchase order chart details',
        }),
      ).getAllByRole('listitem'),
    ).toHaveLength(6)
  })

  it('keeps dashboard content and action access visible while summary data loads', async () => {
    const user = userEvent.setup()
    renderPage('admin', {
      summary: queryResult(undefined, { isLoading: true }),
    })

    expect(
      screen.getByRole('status', { name: 'Loading Out of stock' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Stock actions' }))
    expect(screen.getByRole('link', { name: 'Receive stock' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '30 days' }),
    ).toBeInTheDocument()
  })

  it('reserves chart height while movement data loads', () => {
    renderPage('admin', {
      movement: queryResult(undefined, { isLoading: true }),
    })

    const movementSection = screen
      .getByRole('heading', { name: 'Stock movement' })
      .closest('section')
    expect(movementSection).toHaveClass(
      'min-h-[360px]',
      'xl:min-h-[400px]',
    )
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
    expect(
      within(
        screen.getByRole('table', { name: 'Needs reorder' }),
      ).getByText('Example Phone'),
    ).toBeInTheDocument()
    expect(screen.getByText('Inventory health and warehouse activity at a glance.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '30 days' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Stock actions' }))
    expect(screen.getByRole('link', { name: 'Receive stock' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(movementRetry).toHaveBeenCalledOnce()
  })

  it('shows dynamic movement and zero-total category empty states', async () => {
    const user = userEvent.setup()
    renderPage('admin', {
      categoryValues: queryResult([
        {
          category_id: 1,
          category_name: 'Phones',
          value: '0.00',
        },
      ]),
      lowStock: queryResult([]),
    })
    mocks.useDashboardMovement.mockImplementation((selectedPeriod: number) =>
      queryResult(
        selectedPeriod === 7
          ? {
              period_days: 7,
              bucket: 'day',
              buckets: [
                { date: '2026-01-05', units_in: 0, units_out: 0 },
              ],
            }
          : movement,
      ),
    )

    await user.click(screen.getByRole('button', { name: '7 days' }))

    expect(
      screen.getByText('No inventory value by category.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('No stock movement in the last 7 days.'),
    ).toBeInTheDocument()
    const emptyState = screen
      .getByText('Nothing needs reordering')
      .closest('[role="status"]')
    expect(emptyState).toBeDefined()
    expect(emptyState!.querySelector('svg')).toBeInTheDocument()
    expect(emptyState!.querySelector('svg')).toHaveClass('text-in-stock')
    expect(screen.queryByText('Revenue')).not.toBeInTheDocument()
    expect(screen.queryByText('Profit')).not.toBeInTheDocument()
  })

  it('isolates and retries a category-value error', async () => {
    const user = userEvent.setup()
    const categoryRetry = vi.fn()
    renderPage('admin', {
      categoryValues: queryResult(undefined, {
        isError: true,
        refetch: categoryRetry,
      }),
    })

    expect(
      screen.getByText('Category inventory values could not be loaded.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(categoryRetry).toHaveBeenCalledOnce()
  })

  it('isolates and retries a needs-reorder error', async () => {
    const user = userEvent.setup()
    const lowStockRetry = vi.fn()
    renderPage('admin', {
      lowStock: queryResult(undefined, {
        isError: true,
        refetch: lowStockRetry,
      }),
    })

    expect(
      screen.getByText('Products needing reorder could not be loaded.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(lowStockRetry).toHaveBeenCalledOnce()
  })
})

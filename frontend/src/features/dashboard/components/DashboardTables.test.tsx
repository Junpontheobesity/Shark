import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  DashboardLowStockProduct,
  DashboardOpenPurchaseOrder,
  DashboardRecentActivity,
} from '../types'
import {
  NeedsReorderTable,
  OpenPurchaseOrdersTable,
  RecentActivityTimeline,
} from './DashboardTables'

const rows = [
  {
    product_id: 1,
    sku: 'PHONE-001',
    name: 'Low Stock Phone',
    quantity_on_hand: 2,
    reorder_level: 5,
    shortfall: 3,
    on_order: 2,
  },
  {
    product_id: 2,
    sku: 'PHONE-000',
    name: 'Out of Stock Phone',
    quantity_on_hand: 0,
    reorder_level: 5,
    shortfall: 5,
    on_order: 0,
  },
  {
    product_id: 3,
    sku: 'CABLE-001',
    name: 'Low Stock Cable',
    quantity_on_hand: 1,
    reorder_level: 5,
    shortfall: 4,
    on_order: 0,
  },
  {
    product_id: 4,
    sku: 'AABLE-001',
    name: 'Tied Low Stock Cable',
    quantity_on_hand: 1,
    reorder_level: 5,
    shortfall: 4,
    on_order: 3,
  },
] as const

function renderTable(
  role: 'admin' | 'storekeeper',
  tableRows: readonly DashboardLowStockProduct[] = rows,
) {
  return render(
    <MemoryRouter>
      <NeedsReorderTable rows={tableRows} role={role} />
    </MemoryRouter>,
  )
}

describe('NeedsReorderTable', () => {
  it('sorts out-of-stock first, then shortfall descending and SKU', () => {
    renderTable('admin')

    const tableRows = within(
      screen.getByRole('table', { name: 'Needs reorder' }),
    )
      .getAllByRole('row')
      .slice(1)

    expect(tableRows[0]).toHaveTextContent('PHONE-000')
    expect(tableRows[1]).toHaveTextContent('AABLE-001')
    expect(tableRows[2]).toHaveTextContent('CABLE-001')
    expect(tableRows[3]).toHaveTextContent('PHONE-001')
  })

  it('combines name and mono SKU, and renders status badges with icons', () => {
    renderTable('admin')

    const table = screen.getByRole('table', { name: 'Needs reorder' })
    expect(within(table).getByRole('columnheader', { name: 'Product' }))
      .toBeInTheDocument()
    expect(
      within(table).queryByRole('columnheader', { name: 'SKU' }),
    ).not.toBeInTheDocument()

    const outOfStockRow = within(table)
      .getAllByRole('row')
      .find((row) => row.textContent?.includes('PHONE-000'))
    const lowStockRow = within(table)
      .getAllByRole('row')
      .find((row) => row.textContent?.includes('PHONE-001'))

    expect(outOfStockRow).toBeDefined()
    expect(lowStockRow).toBeDefined()
    expect(within(outOfStockRow!).getByText('PHONE-000')).toHaveClass(
      'font-mono',
    )
    expect(within(outOfStockRow!).getByText('out of stock')).toBeInTheDocument()
    expect(within(outOfStockRow!).getByText('out of stock').querySelector('svg'))
      .toBeInTheDocument()
    expect(within(lowStockRow!).getByText('low')).toBeInTheDocument()
    expect(within(lowStockRow!).getByText('low').querySelector('svg'))
      .toBeInTheDocument()
  })

  it('tags zero on-order rows and leaves positive on-order numbers normal', () => {
    renderTable('admin')

    const table = screen.getByRole('table', { name: 'Needs reorder' })
    const outOfStockRow = within(table)
      .getAllByRole('row')
      .find((row) => row.textContent?.includes('PHONE-000'))
    const lowStockRow = within(table)
      .getAllByRole('row')
      .find((row) => row.textContent?.includes('PHONE-001'))

    expect(within(outOfStockRow!).getByText('not ordered')).toBeInTheDocument()
    expect(within(lowStockRow!).getAllByRole('cell')[4]).toHaveTextContent(
      '2',
    )
    expect(within(lowStockRow!).queryByText('not ordered')).not.toBeInTheDocument()
  })

  it('shows plain View actions to admins and storekeepers', () => {
    const { unmount } = renderTable('admin')

    let table = screen.getByRole('table', { name: 'Needs reorder' })
    expect(within(table).queryByRole('link', { name: 'Create PO' }))
      .not.toBeInTheDocument()
    expect(within(table).getAllByRole('link', { name: 'View' })[0])
      .toHaveAttribute('href', '/products/2')

    unmount()
    renderTable('storekeeper')

    table = screen.getByRole('table', { name: 'Needs reorder' })
    expect(within(table).queryByRole('link', { name: 'Create PO' }))
      .not.toBeInTheDocument()
    expect(within(table).getAllByRole('link', { name: 'View' })[0])
      .toHaveAttribute('href', '/products/2')
  })

  it('caps the dashboard view at 8 rows and expands in place', async () => {
    const user = userEvent.setup()
    const nineRows = Array.from({ length: 9 }, (_, index) => ({
      ...rows[0],
      product_id: index + 10,
      sku: `SKU-${String(index).padStart(2, '0')}`,
      name: `Product ${index}`,
      quantity_on_hand: index === 0 ? 0 : 1,
      shortfall: 9 - index,
    }))

    renderTable('admin', nineRows)

    let tableRows = within(
      screen.getByRole('table', { name: 'Needs reorder' }),
    )
      .getAllByRole('row')
      .slice(1)
    expect(tableRows).toHaveLength(8)
    expect(tableRows[0]).toHaveTextContent('Product 0')
    expect(tableRows[7]).toHaveTextContent('Product 7')

    await user.click(screen.getByRole('button', { name: 'Show all 9' }))

    tableRows = within(
      screen.getByRole('table', { name: 'Needs reorder' }),
    )
      .getAllByRole('row')
      .slice(1)
    expect(tableRows).toHaveLength(9)
    expect(tableRows[8]).toHaveTextContent('Product 8')
    expect(
      screen.queryByRole('button', { name: 'Show all 9' }),
    ).not.toBeInTheDocument()
  })

  it('does not show a toggle for 8 or fewer rows', () => {
    renderTable('admin')

    expect(
      screen.queryByRole('button', { name: /show all/i }),
    ).not.toBeInTheDocument()
  })
})

describe('OpenPurchaseOrdersTable', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  const orderedRow: DashboardOpenPurchaseOrder = {
    id: 8,
    po_number: 'PO-000008',
    status: 'ORDERED',
    supplier_name: 'Example Supplier',
    expected_date: '2026-01-04',
    is_overdue: true,
    outstanding_quantity: 12,
    outstanding_value: '240.00',
  }

  function renderOpenPurchaseOrders(
    rows: readonly DashboardOpenPurchaseOrder[] = [orderedRow],
  ) {
    return render(
      <MemoryRouter>
        <OpenPurchaseOrdersTable rows={rows} />
      </MemoryRouter>,
    )
  }

  it('shows date-only overdue days and a mono PO number', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-10T12:00:00Z'))
    renderOpenPurchaseOrders()

    const table = screen.getByRole('table', { name: 'Open purchase orders' })
    expect(within(table).getByText('6 days overdue')).toHaveClass(
      'text-out-of-stock',
    )
    expect(within(table).getByText('PO-000008')).toHaveClass('font-mono')
  })

  it('uses the same receive action for admins and storekeepers', () => {
    const { unmount } = renderOpenPurchaseOrders()
    let table = screen.getByRole('table', { name: 'Open purchase orders' })
    expect(within(table).getByRole('link', { name: 'Receive' }))
      .toHaveAttribute('href', '/purchase-orders/8/receive')

    unmount()
    renderOpenPurchaseOrders()
    table = screen.getByRole('table', { name: 'Open purchase orders' })
    expect(within(table).getByRole('link', { name: 'Receive' }))
      .toHaveAttribute('href', '/purchase-orders/8/receive')
  })

  it('uses view for a non-receivable status', () => {
    renderOpenPurchaseOrders([
      { ...orderedRow, status: 'RECEIVED' },
    ])

    const table = screen.getByRole('table', { name: 'Open purchase orders' })
    expect(within(table).getByRole('link', { name: 'View' }))
      .toHaveAttribute('href', '/purchase-orders/8')
  })
})

describe('RecentActivityTimeline', () => {
  const rows: readonly DashboardRecentActivity[] = [
    {
      id: 20,
      doc_number: 'RCV-000020',
      doc_type: 'RECEIPT',
      reason_code: null,
      product_name: 'Phone One',
      units: 12,
      created_by: 'admin',
      created_at: '2026-01-10T08:30:00Z',
    },
    {
      id: 21,
      doc_number: 'ISS-000021',
      doc_type: 'ISSUE',
      reason_code: 'DAMAGED_LOST',
      product_name: '2 products',
      units: 4,
      created_by: 'keeper',
      created_at: '2026-01-10T07:30:00Z',
    },
    {
      id: 22,
      doc_number: 'ADJ-000022',
      doc_type: 'ADJUSTMENT',
      reason_code: null,
      product_name: null,
      units: 3,
      created_by: 'admin',
      created_at: '2026-01-10T06:30:00Z',
    },
  ]

  function renderTimeline() {
    return render(
      <MemoryRouter>
        <RecentActivityTimeline rows={rows} />
      </MemoryRouter>,
    )
  }

  it('shows product labels, direction signs, and reason labels', () => {
    renderTimeline()

    const timeline = screen.getByRole('list', {
      name: 'Recent inventory activity',
    })
    expect(within(timeline).getByText('Phone One')).toBeInTheDocument()
    expect(within(timeline).getByText('+12')).toHaveClass(
      'text-in-stock',
    )
    expect(within(timeline).getByText('-4')).toHaveClass(
      'text-foreground',
    )
    expect(within(timeline).getByText('Damaged / Lost')).toBeInTheDocument()
  })

  it('falls back to document number and keeps adjustments neutral', () => {
    renderTimeline()

    const timeline = screen.getByRole('list', {
      name: 'Recent inventory activity',
    })
    expect(within(timeline).getAllByText('ADJ-000022')).toHaveLength(2)
    expect(within(timeline).getByText('3')).not.toHaveClass(
      'text-success',
    )
    expect(within(timeline).getByText('3')).not.toHaveClass(
      'text-warning',
    )
  })
})

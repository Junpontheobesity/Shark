import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { DashboardOpenPurchaseOrder } from '../types'
import {
  buildOpenPurchaseOrderChartRows,
  OpenPurchaseOrderCommitmentChart,
} from './OpenPurchaseOrderCommitmentChart'

function createPurchaseOrder(
  index: number,
  overrides: Partial<DashboardOpenPurchaseOrder> = {},
): DashboardOpenPurchaseOrder {
  return {
    id: index,
    po_number: `PO-${String(index).padStart(6, '0')}`,
    status: 'ORDERED',
    supplier_name: `Supplier ${index}`,
    expected_date: '2026-12-10',
    is_overdue: false,
    outstanding_quantity: 5,
    outstanding_value: '125.50',
    ...overrides,
  }
}

describe('OpenPurchaseOrderCommitmentChart', () => {
  it('builds PO commitment chart rows without changing order', () => {
    const purchaseOrders = [
      createPurchaseOrder(1, {
        expected_date: null,
        outstanding_value: '0.00',
      }),
      createPurchaseOrder(2, {
        expected_date: '2026-12-01',
        is_overdue: true,
        outstanding_value: '275.25',
      }),
    ]

    expect(buildOpenPurchaseOrderChartRows(purchaseOrders)).toEqual([
      {
        po_number: 'PO-000001',
        supplier_name: 'Supplier 1',
        expected_date: null,
        is_overdue: false,
        outstanding_value: 0,
      },
      {
        po_number: 'PO-000002',
        supplier_name: 'Supplier 2',
        expected_date: '2026-12-01',
        is_overdue: true,
        outstanding_value: 275.25,
      },
    ])
  })

  it('shows up to six API rows with date, overdue, and zero-value text', () => {
    const purchaseOrders = Array.from({ length: 7 }, (_, index) =>
      createPurchaseOrder(index + 1, {
        expected_date: index === 0 ? null : '2026-12-01',
        is_overdue: index === 1,
        outstanding_value: index === 0 ? '0.00' : '125.50',
      }),
    )

    render(
      <OpenPurchaseOrderCommitmentChart purchaseOrders={purchaseOrders} />,
    )

    expect(
      screen.getByRole('img', {
        name: 'Outstanding purchase value by open purchase order',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Outstanding purchase cost/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Not set/)).toBeInTheDocument()
    expect(screen.getByText('Overdue')).toBeInTheDocument()
    expect(screen.getByText('$0.00')).toBeInTheDocument()

    const chartRows = screen.getByRole('list', {
      name: 'Open purchase order chart details',
    })
    const visibleRows = within(chartRows).getAllByRole('listitem')

    expect(visibleRows).toHaveLength(6)
    expect(visibleRows[0]).toHaveTextContent('PO-000001')
    expect(visibleRows[0]).toHaveTextContent('Not set')
    expect(visibleRows[0]).toHaveTextContent('$0.00')
    expect(visibleRows[1]).toHaveTextContent('PO-000002')
    expect(visibleRows[1]).toHaveTextContent('Overdue')
    expect(
      within(chartRows).queryByText('PO-000007'),
    ).not.toBeInTheDocument()
  })
})

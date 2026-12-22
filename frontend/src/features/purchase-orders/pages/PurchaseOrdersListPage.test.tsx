import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  role: 'admin' as 'admin' | 'storekeeper',
  purchaseOrders: {
    isLoading: false,
    error: null,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 21,
          po_number: 'PO-000021',
          supplier: 8,
          supplier_name: 'SHARK Vendor',
          status: 'DRAFT',
          order_date: '2026-12-15',
          expected_date: '2026-12-22',
          notes: 'December restock',
          created_by: 3,
          line_count: 1,
          outstanding_quantity: 5,
          total_cost: '1499.95',
          lines: [
            {
              id: 41,
              product: 12,
              quantity_ordered: 5,
              quantity_received: 0,
              unit_cost: '299.99',
            },
          ],
          created_at: '2026-12-15T00:00:00Z',
          updated_at: '2026-12-15T00:00:00Z',
        },
      ],
    },
  },
  purchaseOrderParams: [] as Array<{
    page: number
    page_size: number
    status?: string
    supplier?: number
  }>,
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/purchase-orders/hooks', () => ({
  usePurchaseOrders: (params: {
    page: number
    page_size: number
    status?: string
    supplier?: number
  }) => {
    mocks.purchaseOrderParams.push(params)
    return mocks.purchaseOrders
  },
}))

import { PurchaseOrdersListPage } from './PurchaseOrdersListPage'

function LocationOutput() {
  const location = useLocation()
  return <output data-testid="location-search">{location.search}</output>
}

function renderPurchaseOrders(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <PurchaseOrdersListPage />
      <LocationOutput />
    </MemoryRouter>,
  )
}

function getLocationParams() {
  const search = screen.getByTestId('location-search').textContent ?? ''
  return Object.fromEntries(new URLSearchParams(search))
}

describe('PurchaseOrdersListPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
    mocks.purchaseOrders.data.count = 1
    mocks.purchaseOrderParams.length = 0
  })

  it('maps URL filters and paging to the purchase-order query', () => {
    renderPurchaseOrders(
      '/purchase-orders?status=ORDERED&supplier=8&page=3&tab=archive',
    )

    expect(
      mocks.purchaseOrderParams[mocks.purchaseOrderParams.length - 1],
    ).toEqual({
      page: 3,
      page_size: 20,
      status: 'ORDERED',
      supplier: 8,
    })
  })

  it('shows purchase orders and an admin-only create action', () => {
    renderPurchaseOrders('/purchase-orders')
    expect(
      screen.getByRole('heading', { name: 'Purchase orders' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'PO-000021' })).toHaveAttribute(
      'href',
      '/purchase-orders/21',
    )
    expect(
      screen.getByRole('link', { name: 'New purchase order' }),
    ).toBeInTheDocument()
    expect(screen.getByText('SHARK Vendor')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Outstanding' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Total cost' })).toBeInTheDocument()
    expect(screen.getByText('$1,499.95')).toBeInTheDocument()
  })

  it('preserves other URL parameters and resets paging when status changes', async () => {
    const user = userEvent.setup()
    renderPurchaseOrders(
      '/purchase-orders?status=DRAFT&supplier=8&page=3&tab=archive',
    )

    await user.selectOptions(screen.getByLabelText('Status'), 'ORDERED')

    expect(getLocationParams()).toEqual({
      status: 'ORDERED',
      supplier: '8',
      tab: 'archive',
    })
  })

  it('preserves other URL parameters and resets paging when supplier changes', async () => {
    const user = userEvent.setup()
    renderPurchaseOrders(
      '/purchase-orders?status=ORDERED&supplier=8&page=3&tab=archive',
    )

    const supplierInput = screen.getByLabelText('Supplier ID')
    await user.clear(supplierInput)
    await user.type(supplierInput, '42')

    expect(getLocationParams()).toEqual({
      status: 'ORDERED',
      tab: 'archive',
      supplier: '42',
    })
  })

  it('preserves filters and unrelated URL parameters when changing pages', async () => {
    const user = userEvent.setup()
    mocks.purchaseOrders.data.count = 41
    renderPurchaseOrders(
      '/purchase-orders?status=ORDERED&supplier=8&page=1&tab=archive',
    )

    await user.click(screen.getByRole('button', { name: 'Next page' }))

    expect(getLocationParams()).toEqual({
      status: 'ORDERED',
      supplier: '8',
      page: '2',
      tab: 'archive',
    })
  })

  it('hides the create action from storekeepers', () => {
    mocks.role = 'storekeeper'
    renderPurchaseOrders('/purchase-orders')

    expect(
      screen.queryByRole('link', { name: 'New purchase order' }),
    ).not.toBeInTheDocument()
  })
})

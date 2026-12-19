import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from './DashboardPage'

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useDashboardSummary: vi.fn(),
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: mocks.useAuth,
}))

vi.mock('@/features/dashboard/hooks', () => ({
  useDashboardSummary: mocks.useDashboardSummary,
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

function renderPage(role: 'admin' | 'storekeeper') {
  mocks.useAuth.mockReturnValue({
    role,
    user: { username: 'test', full_name: 'Test User' },
  })
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useDashboardSummary.mockReturnValue({
      data: summary,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
  })

  it('renders the 30-day summary, alerts, and admin actions', () => {
    renderPage('admin')

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByText('$1250.00')).toBeInTheDocument()
    expect(screen.getByText('Retail value: $1800.00')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByText('2 out of stock')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('$640.00 outstanding')).toBeInTheDocument()
    expect(screen.getByText('$75.00')).toBeInTheDocument()
    expect(screen.getByText('Last 30 days')).toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: '2 out-of-stock products' }),
    ).toHaveAttribute('href', '/products?low_stock=true')
    expect(
      screen.getByRole('link', { name: '1 overdue purchase order' }),
    ).toHaveAttribute('href', '/purchase-orders')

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

    await user.click(screen.getByRole('button', { name: '90 days' }))

    expect(
      mocks.useDashboardSummary,
    ).toHaveBeenLastCalledWith(90)
    expect(screen.getByRole('button', { name: '90 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('keeps controls visible while summary is loading', () => {
    mocks.useDashboardSummary.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    })
    renderPage('admin')

    expect(screen.queryByRole('status', { name: 'Loading summary' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('status')).toHaveLength(4)
    expect(screen.getByRole('button', { name: '30 days' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Receive stock' })).toBeInTheDocument()
  })

  it('shows a retry state and unavailable cards on error', async () => {
    const refetch = vi.fn()
    mocks.useDashboardSummary.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    })
    const user = userEvent.setup()
    renderPage('admin')

    expect(screen.getByText('Dashboard summary unavailable')).toBeInTheDocument()
    expect(screen.getAllByText('Unavailable')).toHaveLength(4)
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(refetch).toHaveBeenCalledOnce()
  })

  it('does not render charts, tables, or recent activity', () => {
    const { container } = renderPage('admin')

    expect(container.querySelector('table')).not.toBeInTheDocument()
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
    expect(screen.queryByText(/Recent activity/i)).not.toBeInTheDocument()
  })
})

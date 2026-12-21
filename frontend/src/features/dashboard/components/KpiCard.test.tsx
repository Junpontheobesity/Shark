import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { KpiCard } from './KpiCard'

describe('KpiCard', () => {
  it('renders title, value, and sub-value', () => {
    render(
      <KpiCard
        title="Stock Value"
        value="$1,250.00"
        subValue="Retail value: $1,800.00"
      />,
    )

    expect(screen.getByText('Stock Value')).toBeInTheDocument()
    expect(screen.getByText('$1,250.00')).toBeInTheDocument()
    expect(
      screen.getByText('Retail value: $1,800.00'),
    ).toBeInTheDocument()
  })

  it('renders an accessible loading state', () => {
    render(
      <MemoryRouter>
        <KpiCard title="Losses" to="/products" isLoading />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('status', { name: 'Loading Losses' }),
    ).toHaveAttribute('aria-busy', 'true')
    expect(screen.getAllByText('Loading Losses').length).toBeGreaterThan(0)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('renders unavailable instead of fake business data', () => {
    render(
      <MemoryRouter>
        <KpiCard title="Open Purchase Orders" to="/purchase-orders" isError />
      </MemoryRouter>,
    )

    expect(screen.getByText('Unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('renders the whole card as a linked, accessible KPI', () => {
    render(
      <MemoryRouter>
        <KpiCard
          title="Out of stock"
          value="2"
          subValue="needs reorder"
          to="/products?out_of_stock=true"
          tone="destructive"
          icon={<span data-testid="out-of-stock-icon">icon</span>}
          badge={<span>1 overdue</span>}
        />
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: /Out of stock/ })
    expect(link).toHaveAttribute('href', '/products?out_of_stock=true')
    expect(link).toHaveClass('focus-visible:outline-2')
    expect(link).toHaveTextContent('Out of stock')
    expect(link).toHaveTextContent('2')
    expect(link).toHaveTextContent('needs reorder')
    expect(link).toHaveTextContent('1 overdue')
    const icon = screen.getByTestId('out-of-stock-icon').parentElement
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(icon).toHaveClass('text-out-of-stock')
    expect(link.querySelector('article')).toHaveClass('border-t-out-of-stock')
  })
})

import { render, screen } from '@testing-library/react'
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
    render(<KpiCard title="Losses" isLoading />)

    expect(
      screen.getByRole('status', { name: 'Loading Losses' }),
    ).toHaveAttribute('aria-busy', 'true')
    expect(screen.getAllByText('Loading Losses').length).toBeGreaterThan(0)
  })

  it('renders unavailable instead of fake business data', () => {
    render(<KpiCard title="Open Purchase Orders" isError />)

    expect(screen.getByText('Unavailable')).toBeInTheDocument()
  })
})

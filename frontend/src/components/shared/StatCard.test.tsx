import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { StatCard } from './StatCard'

describe('StatCard', () => {
  it('renders value, subValue, and link when provided', () => {
    render(
      <MemoryRouter>
        <StatCard title="Low Stock" value="12" subValue="3 critical" to="/reports" />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link')).toHaveAttribute('href', '/reports')
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('3 critical')).toBeInTheDocument()
  })

  it('shows loading status instead of value while loading', () => {
    render(<StatCard title="Total SKUs" value="99" isLoading />)
    expect(screen.getByRole('status', { name: 'Loading Total SKUs' })).toBeInTheDocument()
    expect(screen.queryByText('99')).not.toBeInTheDocument()
  })
})

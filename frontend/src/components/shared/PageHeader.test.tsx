import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PageHeader } from './PageHeader'

describe('PageHeader', () => {
  it('renders title, description, back link, and actions', () => {
    render(
      <MemoryRouter>
        <PageHeader
          title="Products"
          description="Manage warehouse catalog items."
          backTo="/dashboard"
          backLabel="Back to dashboard"
          actions={<button type="button">Add product</button>}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Products' })).toBeInTheDocument()
    expect(screen.getByText('Manage warehouse catalog items.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute('href', '/dashboard')
    expect(screen.getByRole('button', { name: 'Add product' })).toBeInTheDocument()
  })
})

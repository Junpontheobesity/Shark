import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RoleBadge } from './RoleBadge'

describe('RoleBadge', () => {
  it('renders an Admin badge for both lowercase and uppercase values', () => {
    const { rerender } = render(<RoleBadge role="admin" />)
    expect(screen.getByText('Admin')).toBeInTheDocument()

    rerender(<RoleBadge role="ADMIN" />)
    const badge = screen.getByText('Admin').parentElement
    expect(badge).toHaveClass('text-po-ordered')
  })

  it('renders a Storekeeper badge for storekeeper roles', () => {
    render(<RoleBadge role="STOREKEEPER" />)
    const badge = screen.getByText('Storekeeper').parentElement
    expect(badge).toHaveClass('text-secondary')
  })

  it('renders nothing when role is missing', () => {
    const { container } = render(<RoleBadge role={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})

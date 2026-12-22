import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './StatusBadge'

describe('StatusBadge', () => {
  it('uses the semantic po-ordered variant for ordered statuses', () => {
    render(<StatusBadge status="ORDERED" />)

    const badge = screen.getByText('Ordered')
    expect(badge).toHaveClass('bg-po-ordered-bg', 'text-po-ordered')
  })

  it('renders a dot only when requested', () => {
    render(<StatusBadge status="PARTIALLY_RECEIVED" showDot />)

    const badge = screen.getByText('Partially Received')
    expect(badge.querySelector('span[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('does not render a dot by default', () => {
    render(<StatusBadge status="ORDERED" />)

    expect(
      screen.getByText('Ordered').querySelector('span[aria-hidden="true"]'),
    ).not.toBeInTheDocument()
  })

  it('renders a success icon for received stock', () => {
    render(<StatusBadge status="RECEIVED" />)

    const badge = screen.getByText('Received')
    expect(badge).toHaveClass('bg-po-received-bg', 'text-po-received')
    expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('normalizes whitespace and casing for a warning status', () => {
    render(<StatusBadge status=" partially_received " />)

    const badge = screen.getByText('Partially Received')
    expect(badge).toHaveClass('bg-po-partial-bg', 'text-po-partial')
    expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders a destructive icon for cancelled purchase orders', () => {
    render(<StatusBadge status="CANCELLED" />)

    const badge = screen.getByText('Cancelled')
    expect(badge).toHaveClass('bg-po-cancelled-bg', 'text-po-cancelled')
    expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('keeps unknown statuses on the default text-only path', () => {
    render(<StatusBadge status="awaiting_audit" />)

    const badge = screen.getByText('Awaiting Audit')
    expect(badge).toHaveClass('bg-surface-hover')
    expect(badge.querySelector('svg')).not.toBeInTheDocument()
  })

  it('keeps the badge label on one line', () => {
    render(<StatusBadge status="PARTIALLY_RECEIVED" />)

    expect(screen.getByText('Partially Received')).toHaveClass('whitespace-nowrap')
  })
})

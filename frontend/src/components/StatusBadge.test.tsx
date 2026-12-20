import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './StatusBadge'

describe('StatusBadge', () => {
  it('keeps the default badge behavior unchanged', () => {
    render(<StatusBadge status="ORDERED" />)

    const badge = screen.getByText('Ordered')
    expect(badge.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  })

  it('renders a dot only when requested', () => {
    render(<StatusBadge status="PARTIALLY_RECEIVED" showDot />)

    const badge = screen.getByText('Partially Received')
    expect(badge.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
  })
})

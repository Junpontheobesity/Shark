import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Badge } from './badge'

describe('Badge', () => {
  it('uses compact status presentation with readable semantic text', () => {
    render(<Badge variant="warning">Low Stock</Badge>)

    const badge = screen.getByText('Low Stock')
    expect(badge).toHaveClass('text-low-stock')
    expect(badge).toHaveClass('rounded-md')
    expect(badge).not.toHaveClass('rounded-full')
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from './button'

describe('Button', () => {
  it('renders the navy default variant and preserves a visible focus state', () => {
    render(<Button>Save</Button>)

    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toHaveClass('bg-primary')
    expect(button).toHaveClass('focus-visible:outline-ring')
  })

  it('supports compact secondary actions and disabled semantics', () => {
    render(
      <Button variant="outline" size="sm" disabled>
        Previous
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Previous' })
    expect(button).toBeDisabled()
    expect(button).toHaveClass('h-9')
  })
})

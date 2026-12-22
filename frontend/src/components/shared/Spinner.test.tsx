import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Spinner } from './Spinner'

describe('Spinner', () => {
  it('announces loading status by default', () => {
    render(<Spinner label="Saving changes..." />)
    expect(screen.getByRole('status', { name: 'Saving changes...' })).toBeInTheDocument()
  })

  it('hides itself from assistive tech when decorative', () => {
    const { container } = render(<Spinner decorative />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})

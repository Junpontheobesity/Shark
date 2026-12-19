import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { LoaderSet, Spinner } from './xevrion-loader-set'

describe('Xevrion loader set', () => {
  it('updates the spinner status label when done', () => {
    const { rerender } = render(<Spinner />)

    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()

    rerender(<Spinner done />)

    expect(screen.getByRole('status', { name: 'Loaded' })).toBeInTheDocument()
  })

  it('lets a tile finish from the keyboard', async () => {
    render(<LoaderSet />)

    const dotsTile = screen.getByRole('button', { name: 'Finish dots' })
    dotsTile.focus()
    await userEvent.keyboard('{Enter}')

    expect(screen.getByRole('status', { name: 'Dots finished' })).toBeInTheDocument()
    expect(dotsTile).toHaveAttribute('aria-disabled', 'true')
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState, ErrorState, LoadingState } from './QueryState'

describe('LoadingState', () => {
  it('renders an accessible section loading status', () => {
    render(<LoadingState label="Loading purchase order..." />)

    expect(
      screen.getByRole('status', { name: 'Loading purchase order...' }),
    ).toHaveAttribute('aria-busy', 'true')
  })

  it('renders an accessible error alert and retry action', () => {
    const onRetry = vi.fn()
    render(
      <ErrorState
        message="Purchase order could not be loaded."
        onRetry={onRetry}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Purchase order could not be loaded.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('renders an empty state with an optional action', () => {
    render(
      <EmptyState
        message="No receipts recorded."
        action={<button type="button">Record receipt</button>}
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'No receipts recorded.',
    )
    expect(
      screen.getByRole('button', { name: 'Record receipt' }),
    ).toBeInTheDocument()
  })

  it('renders an optional empty-state icon', () => {
    render(
      <EmptyState
        message="Nothing needs reordering"
        icon={<span data-testid="empty-icon">check</span>}
      />,
    )

    expect(screen.getByTestId('empty-icon')).toBeInTheDocument()
  })
})

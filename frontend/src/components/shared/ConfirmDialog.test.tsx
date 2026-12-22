import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

describe('ConfirmDialog', () => {
  it('shows pending spinner feedback while confirm is disabled', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
        title="Cancel purchase order?"
        description="This cancels the remaining remainder."
        confirmLabel="Cancel purchase order"
        confirmDisabled
      />,
    )

    expect(
      screen.getByRole('status', { name: 'Cancel purchase order in progress' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Cancel purchase order in progress' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Cancel purchase order in progress' }),
    ).toHaveClass('w-full', 'whitespace-nowrap', 'sm:w-auto', 'sm:min-w-44')
  })
})

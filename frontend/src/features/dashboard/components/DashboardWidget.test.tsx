import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DashboardWidget } from './DashboardWidget'

function renderWidget(
  overrides: Partial<Parameters<typeof DashboardWidget>[0]> = {},
) {
  return render(
    <DashboardWidget
      title="Open purchase orders"
      isLoading={false}
      isError={false}
      onRetry={vi.fn()}
      errorMessage="Purchase orders could not be loaded."
      emptyMessage="There are no open purchase orders."
      {...overrides}
    >
      <p>PO-000001</p>
    </DashboardWidget>,
  )
}

describe('DashboardWidget', () => {
  it('announces loading and hides stale children', () => {
    renderWidget({ isLoading: true })

    expect(
      screen.getByRole('status', { name: 'Loading open purchase orders' }),
    ).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('PO-000001')).not.toBeInTheDocument()
  })

  it('announces errors and retries the failed widget', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    renderWidget({ isError: true, onRetry })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Purchase orders could not be loaded.',
    )
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('renders an empty state without rendering chart or table content', () => {
    renderWidget({ isEmpty: true })

    expect(screen.getByRole('status')).toHaveTextContent(
      'There are no open purchase orders.',
    )
    expect(screen.queryByText('PO-000001')).not.toBeInTheDocument()
  })

  it('forwards an empty-state icon', () => {
    renderWidget({
      isEmpty: true,
      emptyIcon: <span data-testid="empty-icon">check</span>,
    })

    expect(screen.getByTestId('empty-icon')).toBeInTheDocument()
  })
})

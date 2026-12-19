import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './dialog'

describe('Dialog', () => {
  it('renders a narrow-screen-safe navy token surface', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel purchase order?</DialogTitle>
            <DialogDescription>Only the remaining quantity will be cancelled.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    )

    expect(screen.getByRole('dialog')).toHaveClass('max-h-[calc(100vh-2rem)]')
    expect(screen.getByRole('dialog')).toHaveClass('bg-surface')
  })
})

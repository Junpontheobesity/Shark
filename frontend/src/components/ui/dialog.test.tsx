/// <reference types="node" />

import { readFileSync } from 'node:fs'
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
  it('uses state-aware overlay and content animation hooks', () => {
    const indexCss = readFileSync(
      `${process.cwd()}/src/index.css`,
      'utf8',
    )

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

    expect(document.querySelector('.dialog-overlay')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveClass('dialog-content')
    expect(indexCss).toContain('.dialog-content[data-state="open"]')
    expect(indexCss).toContain('.popover-content[data-state="open"]')
    expect(indexCss).toContain('.select-content[data-state="open"]')
  })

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

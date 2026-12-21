import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table'

describe('Table', () => {
  it('renders semantic table elements with the shared surface styles', () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>SH-001</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    )

    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'SKU' })).toHaveClass(
      'h-[36px]',
      'text-xs',
      'text-muted',
    )
    expect(screen.getByRole('row', { name: 'SH-001' })).toHaveClass(
      'min-h-[40px]',
    )
    expect(screen.getByRole('cell', { name: 'SH-001' })).toHaveClass(
      'text-sm',
    )
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DataTable } from './DataTable'

describe('DataTable', () => {
  it('renders an accessible loading row while preserving pagination controls', () => {
    render(
      <DataTable
        columns={[
          {
            id: 'name',
            header: 'Name',
            cell: (row: { name: string }) => row.name,
          },
        ]}
        rows={[]}
        getRowId={(row: { name: string }) => row.name}
        page={1}
        pageSize={20}
        total={40}
        sort={null}
        onPageChange={vi.fn()}
        onSortChange={vi.fn()}
        isLoading
      />,
    )

    expect(screen.getByRole('status', { name: 'Loading results' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })
})

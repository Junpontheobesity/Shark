import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  role: 'admin' as 'admin' | 'storekeeper',
  suppliers: {
    isLoading: false,
    error: null,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 8,
          name: 'SHARK Vendor',
          contact_person: 'Alex',
          phone: '555-0100',
          email: 'alex@example.com',
          address: 'Test Street',
          is_active: true,
          created_at: '2026-12-15T00:00:00Z',
          updated_at: '2026-12-15T00:00:00Z',
        },
      ],
    },
  },
  supplierQueryParams: [] as Array<{
    is_active?: boolean
    page_size: number
  }>,
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/suppliers/hooks', () => ({
  useSuppliers: (params: { is_active?: boolean; page_size: number }) => {
    mocks.supplierQueryParams.push(params)
    return mocks.suppliers
  },
  useCreateSupplier: () => ({
    mutateAsync: mocks.createMutate,
    isPending: false,
  }),
  useUpdateSupplier: () => ({
    mutateAsync: mocks.updateMutate,
    isPending: false,
  }),
}))

import { SuppliersPage } from './SuppliersPage'

describe('SuppliersPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
    mocks.supplierQueryParams.length = 0
  })

  it('shows supplier information and an admin-only add action', () => {
    render(
      <MemoryRouter>
        <SuppliersPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Suppliers' }),
    ).toBeInTheDocument()
    expect(screen.getByText('SHARK Vendor')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'New supplier' }),
    ).toBeInTheDocument()
  })

  it('hides create and edit controls from storekeepers', () => {
    mocks.role = 'storekeeper'
    render(
      <MemoryRouter>
        <SuppliersPage />
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('button', { name: 'New supplier' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Edit SHARK Vendor' }),
    ).not.toBeInTheDocument()
  })

  it('opens and submits the create supplier dialog', async () => {
    mocks.createMutate.mockResolvedValue({ id: 9, name: 'New Vendor' })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <SuppliersPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'New supplier' }))
    await user.type(screen.getByLabelText('Name'), 'New Vendor')
    await user.type(screen.getByLabelText('Email'), 'vendor@example.com')
    await user.click(screen.getByRole('button', { name: 'Create supplier' }))

    expect(mocks.createMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'New Vendor',
        email: 'vendor@example.com',
      }),
    )
  })

  it('opens the selected supplier in the edit dialog', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <SuppliersPage />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', { name: 'Edit SHARK Vendor' }),
    )
    expect(
      screen.getByRole('heading', { name: 'Edit supplier' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('SHARK Vendor')
  })

  it.each([
    ['/suppliers?is_active=true', true],
    ['/suppliers?is_active=false', false],
    ['/suppliers', undefined],
    ['/suppliers?is_active=invalid', undefined],
  ] as const)(
    'passes the active filter from %s to the supplier query',
    (initialEntry, expectedIsActive) => {
      render(
        <MemoryRouter initialEntries={[initialEntry]}>
          <SuppliersPage />
        </MemoryRouter>,
      )

      expect(
        mocks.supplierQueryParams[mocks.supplierQueryParams.length - 1],
      ).toEqual({
        is_active: expectedIsActive,
        page_size: 20,
      })
    },
  )
})

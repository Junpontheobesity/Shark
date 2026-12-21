import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  role: 'admin' as 'admin' | 'storekeeper',
  categories: {
    isLoading: false,
    error: null,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 3,
          name: 'Audio',
          description: 'Headphones and speakers',
          created_at: '2026-12-15T00:00:00Z',
          updated_at: '2026-12-15T00:00:00Z',
        },
      ],
    },
  },
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/categories/hooks', () => ({
  useCategories: () => mocks.categories,
  useCreateCategory: () => ({
    mutateAsync: mocks.createMutate,
    isPending: false,
  }),
  useUpdateCategory: () => ({
    mutateAsync: mocks.updateMutate,
    isPending: false,
  }),
}))

import { CategoriesPage } from './CategoriesPage'

describe('CategoriesPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
  })

  it('shows an admin-only add action and category rows', () => {
    render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Categories' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Audio')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'New category' }),
    ).toBeInTheDocument()
  })

  it('hides create and edit controls from storekeepers', () => {
    mocks.role = 'storekeeper'
    render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('button', { name: 'New category' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Edit Audio' }),
    ).not.toBeInTheDocument()
  })

  it('opens and submits the create category dialog', async () => {
    mocks.createMutate.mockResolvedValue({ id: 4, name: 'Storage' })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'New category' }))
    await user.type(screen.getByLabelText('Name'), 'Storage')
    await user.type(
      screen.getByLabelText('Description'),
      'Storage devices',
    )
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(mocks.createMutate).toHaveBeenCalledWith({
      name: 'Storage',
      description: 'Storage devices',
    })
  })

  it('opens the selected category in the edit dialog', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Edit Audio' }))
    expect(
      screen.getByRole('heading', { name: 'Edit category' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Audio')
  })
})

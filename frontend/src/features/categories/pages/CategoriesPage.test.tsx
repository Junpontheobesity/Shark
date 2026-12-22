import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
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
  categoryQueryParams: [] as Array<{
    page: number
    page_size: number
  }>,
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/categories/hooks', () => ({
  useCategories: (params: { page: number; page_size: number }) => {
    mocks.categoryQueryParams.push(params)
    return mocks.categories
  },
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

function LocationOutput() {
  const location = useLocation()
  return <output data-testid="location-search">{location.search}</output>
}

describe('CategoriesPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
    mocks.categories.data.count = 1
    mocks.categoryQueryParams.length = 0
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

  it.each([
    ['/categories?page=2', 2],
    ['/categories?page=0', 1],
    ['/categories?page=abc', 1],
    ['/categories', 1],
  ] as const)(
    'reads page query param from %s safely',
    (initialEntry, expectedPage) => {
      render(
        <MemoryRouter initialEntries={[initialEntry]}>
          <CategoriesPage />
        </MemoryRouter>,
      )

      expect(
        mocks.categoryQueryParams[mocks.categoryQueryParams.length - 1],
      ).toEqual({
        page: expectedPage,
        page_size: 20,
      })
    },
  )

  it('syncs pagination controls with the URL so records past page 1 are reachable', async () => {
    mocks.categories.data.count = 25
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/categories']}>
        <CategoriesPage />
        <LocationOutput />
      </MemoryRouter>,
    )

    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next page' }))

    expect(screen.getByTestId('location-search')).toHaveTextContent('?page=2')
    expect(
      mocks.categoryQueryParams[mocks.categoryQueryParams.length - 1],
    ).toEqual({
      page: 2,
      page_size: 20,
    })
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Previous page' }))

    expect(screen.getByTestId('location-search')).toHaveTextContent('?page=1')
    expect(
      mocks.categoryQueryParams[mocks.categoryQueryParams.length - 1],
    ).toEqual({
      page: 1,
      page_size: 20,
    })
  })
})

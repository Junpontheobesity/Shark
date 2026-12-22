import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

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
          has_image: false,
          image_name: null as string | null,
          image_content_type: null as string | null,
          image_url: null as string | null,
        },
      ],
    },
  },
  supplierQueryParams: [] as Array<{
    is_active?: boolean
    page: number
    page_size: number
  }>,
  imageGet: vi.fn(),
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}))

vi.mock('@/lib/apiClient', () => ({
  apiClient: { get: mocks.imageGet },
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/suppliers/hooks', () => ({
  useSuppliers: (params: {
    is_active?: boolean
    page: number
    page_size: number
  }) => {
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

function LocationOutput() {
  const location = useLocation()
  return <output data-testid="location-search">{location.search}</output>
}

beforeAll(() => {
  if (!Element.prototype.scrollIntoView) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      value: vi.fn(),
      writable: true,
    })
  }
})

describe('SuppliersPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
    mocks.suppliers.data.count = 1
    mocks.suppliers.data.results[0].has_image = false
    mocks.suppliers.data.results[0].image_url = null
    mocks.supplierQueryParams.length = 0
    mocks.imageGet.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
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
        page: 1,
        page_size: 20,
      })
    },
  )

  it.each([
    ['/suppliers?is_active=true&page=2', true, 2],
    ['/suppliers?page=0', undefined, 1],
    ['/suppliers?page=abc', undefined, 1],
  ] as const)(
    'reads page and active filter from %s',
    (initialEntry, expectedIsActive, expectedPage) => {
      render(
        <MemoryRouter initialEntries={[initialEntry]}>
          <SuppliersPage />
        </MemoryRouter>,
      )

      expect(
        mocks.supplierQueryParams[mocks.supplierQueryParams.length - 1],
      ).toEqual({
        is_active: expectedIsActive,
        page: expectedPage,
        page_size: 20,
      })
    },
  )

  it('syncs pagination controls with the URL while preserving active filter', async () => {
    mocks.suppliers.data.count = 25
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/suppliers?is_active=true']}>
        <SuppliersPage />
        <LocationOutput />
      </MemoryRouter>,
    )

    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next page' }))

    const nextSearch = screen.getByTestId('location-search').textContent
    expect(nextSearch).toContain('is_active=true')
    expect(nextSearch).toContain('page=2')
    expect(
      mocks.supplierQueryParams[mocks.supplierQueryParams.length - 1],
    ).toEqual({
      is_active: true,
      page: 2,
      page_size: 20,
    })
  })

  it('resets page to 1 when changing the status filter', async () => {
    mocks.suppliers.data.count = 25
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/suppliers?page=2']}>
        <SuppliersPage />
        <LocationOutput />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(await screen.findByRole('option', { name: 'Active' }))

    await waitFor(() => {
      const search = screen.getByTestId('location-search').textContent
      expect(search).toContain('is_active=true')
      expect(search).not.toContain('page=')
    })
    expect(
      mocks.supplierQueryParams[mocks.supplierQueryParams.length - 1],
    ).toEqual({
      is_active: true,
      page: 1,
      page_size: 20,
    })
  })

  it('renders a thumbnail when has_image is true and skips fetching when false', async () => {
    const createObjectURL = vi.fn().mockReturnValue('blob:supplier-thumb')
    const revokeObjectURL = vi.fn()
    const NativeURL = URL
    vi.stubGlobal(
      'URL',
      Object.assign(class extends NativeURL {}, {
        createObjectURL,
        revokeObjectURL,
      }),
    )
    mocks.suppliers.data.results[0].has_image = true
    mocks.suppliers.data.results[0].image_url = '/suppliers/8/image/'
    mocks.imageGet.mockResolvedValue({ data: new Blob() })

    const { unmount } = render(
      <MemoryRouter>
        <SuppliersPage />
      </MemoryRouter>,
    )

    const image = await screen.findByRole('img', { name: 'SHARK Vendor' })
    expect(image).toHaveAttribute('src', 'blob:supplier-thumb')
    expect(mocks.imageGet).toHaveBeenCalledWith('/suppliers/8/image/', {
      responseType: 'blob',
    })
    unmount()

    mocks.imageGet.mockReset()
    mocks.suppliers.data.results[0].has_image = false
    render(
      <MemoryRouter>
        <SuppliersPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('img', { name: 'SHARK Vendor image placeholder' }),
    ).toBeInTheDocument()
    expect(mocks.imageGet).not.toHaveBeenCalled()
  })
})

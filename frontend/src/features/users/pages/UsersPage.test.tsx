import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/apiClient'

const mocks = vi.hoisted(() => ({
  role: 'admin' as 'admin' | 'storekeeper',
  users: {
    isLoading: false,
    error: null as null | Error,
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 8,
          username: 'keeper',
          full_name: 'Warehouse Keeper',
          email: 'keeper@example.com',
          role: 'STOREKEEPER',
          is_active: true,
        },
      ],
    },
    refetch: vi.fn(),
  },
  queryParams: [] as Array<{ page: number; page_size: number }>,
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  updatePending: false,
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: {
    error: mocks.toastError,
    success: mocks.toastSuccess,
  },
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ role: mocks.role }),
}))

vi.mock('@/features/users/hooks', () => ({
  useUsers: (params: { page: number; page_size: number }) => {
    mocks.queryParams.push(params)
    return mocks.users
  },
  useCreateUser: () => ({
    mutateAsync: mocks.createMutate,
    isPending: false,
  }),
  useUpdateUser: () => ({
    mutateAsync: mocks.updateMutate,
    isPending: mocks.updatePending,
  }),
}))

import { UsersPage } from './UsersPage'

describe('UsersPage', () => {
  beforeEach(() => {
    mocks.role = 'admin'
    mocks.queryParams.length = 0
    mocks.users.isLoading = false
    mocks.users.error = null
    mocks.updatePending = false
    mocks.updateMutate.mockReset()
    mocks.toastError.mockReset()
    mocks.toastSuccess.mockReset()
    mocks.users.data = {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 8,
          username: 'keeper',
          full_name: 'Warehouse Keeper',
          email: 'keeper@example.com',
          role: 'STOREKEEPER',
          is_active: true,
        },
      ],
    }
  })

  it('shows users and the admin create action', () => {
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument()
    expect(screen.getByText('Warehouse Keeper')).toBeInTheDocument()
    expect(screen.getByText('keeper@example.com')).toBeInTheDocument()
    expect(screen.getByText('Storekeeper')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New user' })).toBeInTheDocument()
  })

  it('uses page 20 and updates URL pagination', async () => {
    const user = userEvent.setup()
    mocks.users.data.count = 21

    render(
      <MemoryRouter initialEntries={['/users?page=1']}>
        <UsersPage />
      </MemoryRouter>,
    )

    expect(mocks.queryParams.at(-1)).toEqual({ page: 1, page_size: 20 })
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    await waitFor(() => {
      expect(mocks.queryParams.at(-1)).toEqual({ page: 2, page_size: 20 })
    })
  })

  it('renders loading and empty states', () => {
    mocks.users.isLoading = true
    const loadingView = render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('status', { name: 'Loading results' })).toBeInTheDocument()
    loadingView.unmount()

    mocks.users.isLoading = false
    mocks.users.data = {
      count: 0,
      next: null,
      previous: null,
      results: [],
    }
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('No users found.')).toBeInTheDocument()
  })

  it('shows an error and retries', async () => {
    mocks.users.error = new Error('failed')
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Users could not be loaded.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(mocks.users.refetch).toHaveBeenCalled()
  })

  it('requires confirmation before changing active status', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Deactivate Warehouse Keeper' }))
    expect(screen.getByRole('heading', { name: 'Deactivate Warehouse Keeper?' })).toBeInTheDocument()
    expect(mocks.updateMutate).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Deactivate' }))
    await waitFor(() => {
      expect(mocks.updateMutate).toHaveBeenCalledWith({ is_active: false })
    })
  })

  it('allows activation and cancellation without mutation', async () => {
    mocks.users.data.results[0].is_active = false
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Activate Warehouse Keeper' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(mocks.updateMutate).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Activate Warehouse Keeper' }))
    await user.click(screen.getByRole('button', { name: 'Activate' }))
    await waitFor(() => {
      expect(mocks.updateMutate).toHaveBeenCalledWith({ is_active: true })
    })
  })

  it('locks the status confirmation while pending', async () => {
    mocks.updatePending = true
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Deactivate Warehouse Keeper' }))
    expect(
      screen.getByRole('button', { name: 'Deactivate in progress' }),
    ).toBeDisabled()
  })

  it('shows backend detail errors for status restrictions', async () => {
    mocks.updateMutate.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: {
          detail: ['The last remaining active admin cannot be changed.'],
        },
      }),
    )
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Deactivate Warehouse Keeper' }))
    await user.click(screen.getByRole('button', { name: 'Deactivate' }))

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(
        'The last remaining active admin cannot be changed.',
      )
    })
  })

  it('shows is_active error message for self-deactivation attempts', async () => {
    mocks.updateMutate.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: {
          is_active: ['An admin cannot deactivate themselves.'],
        },
      }),
    )
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Deactivate Warehouse Keeper' }))
    await user.click(screen.getByRole('button', { name: 'Deactivate' }))

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(
        'An admin cannot deactivate themselves.',
      )
    })
  })

  it('normalizes invalid page query params to page 1', () => {
    for (const raw of ['abc', '0', '-3', '1.5']) {
      mocks.queryParams.length = 0
      const view = render(
        <MemoryRouter initialEntries={[`/users?page=${raw}`]}>
          <UsersPage />
        </MemoryRouter>,
      )
      expect(mocks.queryParams.at(-1)).toEqual({ page: 1, page_size: 20 })
      view.unmount()
    }
  })
})

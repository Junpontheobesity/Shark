import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/apiClient'
import { UserDialog } from './UserDialog'

const mocks = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  createPending: false,
  toastError: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: {
    error: mocks.toastError,
    success: vi.fn(),
  },
}))

vi.mock('@/features/users/hooks', () => ({
  useCreateUser: () => ({
    mutateAsync: mocks.createMutate,
    isPending: mocks.createPending,
  }),
  useUpdateUser: () => ({
    mutateAsync: mocks.updateMutate,
    isPending: false,
  }),
}))

describe('UserDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.createPending = false
    mocks.createMutate.mockReset()
    mocks.updateMutate.mockReset()
    mocks.toastError.mockReset()
  })

  it('validates password confirmation and minimum length', async () => {
    const user = userEvent.setup()
    render(
      <UserDialog open onOpenChange={vi.fn()} user={null} />,
    )

    await user.type(screen.getByLabelText(/Username/), 'keeper')
    await user.type(screen.getByLabelText(/Full name/), 'Warehouse Keeper')
    await user.type(screen.getByLabelText(/^Password/), 'short')
    await user.type(screen.getByLabelText(/^Confirm password/), 'different')
    await user.click(screen.getByRole('button', { name: 'Create user' }))

    expect(await screen.findByText('Password must be at least 10 characters')).toBeInTheDocument()
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(mocks.createMutate).not.toHaveBeenCalled()
  })

  it('maps backend field errors to form fields', async () => {
    mocks.createMutate.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: {
          username: ['A user with that username already exists.'],
        },
      }),
    )
    const user = userEvent.setup()
    render(
      <UserDialog open onOpenChange={vi.fn()} user={null} />,
    )

    await user.type(screen.getByLabelText(/Username/), 'keeper')
    await user.type(screen.getByLabelText(/Full name/), 'Warehouse Keeper')
    await user.type(screen.getByLabelText(/^Password/), 'Strong-password-42')
    await user.type(screen.getByLabelText(/^Confirm password/), 'Strong-password-42')
    await user.click(screen.getByRole('button', { name: 'Create user' }))

    expect(await screen.findByText('A user with that username already exists.')).toBeInTheDocument()
  })

  it('shows edit fields and omits password controls', async () => {
    render(
      <UserDialog
        open
        onOpenChange={vi.fn()}
        user={{
          id: 8,
          username: 'keeper',
          full_name: 'Warehouse Keeper',
          email: 'keeper@example.com',
          role: 'STOREKEEPER',
          is_active: true,
        }}
      />,
    )

    expect(screen.getByText('keeper')).toBeInTheDocument()
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Warehouse Keeper')
  })

  it('shows details-level backend errors', async () => {
    mocks.createMutate.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: {
          detail: ['This is a backend account restriction.'],
        },
      }),
    )
    const user = userEvent.setup()
    render(
      <UserDialog open onOpenChange={vi.fn()} user={null} />,
    )

    await user.type(screen.getByLabelText(/Username/), 'keeper')
    await user.type(screen.getByLabelText(/Full name/), 'Warehouse Keeper')
    await user.type(screen.getByLabelText(/^Password/), 'Strong-password-42')
    await user.type(screen.getByLabelText(/^Confirm password/), 'Strong-password-42')
    await user.click(screen.getByRole('button', { name: 'Create user' }))

    expect(await vi.waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        'This is a backend account restriction.',
      ),
    ))
  })

  it('prevents submission while creation is pending', async () => {
    mocks.createPending = true
    const user = userEvent.setup()
    render(
      <UserDialog open onOpenChange={vi.fn()} user={null} />,
    )

    await user.click(screen.getByRole('button', { name: 'Creating user' }))
    expect(mocks.createMutate).not.toHaveBeenCalled()
  })

  it('toasts error message when create returns an ApiError with empty details', async () => {
    mocks.createMutate.mockRejectedValue(
      new ApiError({
        code: 'permission_denied',
        message: 'You do not have permission to perform this action.',
        details: {},
        status: 403,
      }),
    )
    const user = userEvent.setup()
    render(
      <UserDialog open onOpenChange={vi.fn()} user={null} />,
    )

    await user.type(screen.getByLabelText(/Username/), 'keeper')
    await user.type(screen.getByLabelText(/Full name/), 'Warehouse Keeper')
    await user.type(screen.getByLabelText(/^Password/), 'Strong-password-42')
    await user.type(screen.getByLabelText(/^Confirm password/), 'Strong-password-42')
    await user.click(screen.getByRole('button', { name: 'Create user' }))

    await vi.waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        'You do not have permission to perform this action.',
      ),
    )
  })

  it('toasts error message when edit returns an ApiError with empty details', async () => {
    mocks.updateMutate.mockRejectedValue(
      new ApiError({
        code: 'unexpected_error',
        message: 'Server temporarily unavailable.',
        details: {},
        status: 500,
      }),
    )
    const user = userEvent.setup()
    render(
      <UserDialog
        open
        onOpenChange={vi.fn()}
        user={{
          id: 8,
          username: 'keeper',
          full_name: 'Warehouse Keeper',
          email: 'keeper@example.com',
          role: 'STOREKEEPER',
          is_active: true,
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await vi.waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        'Server temporarily unavailable.',
      ),
    )
  })
})

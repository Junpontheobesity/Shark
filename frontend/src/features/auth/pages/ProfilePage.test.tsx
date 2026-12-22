import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/apiClient'
import { ProfilePage } from './ProfilePage'

const mocks = vi.hoisted(() => ({
  changePassword: vi.fn(),
  toastSuccess: vi.fn(),
  auth: {
    user: {
      id: 2,
      username: 'keeper',
      full_name: 'Warehouse Keeper',
      email: 'keeper@example.com',
      role: 'storekeeper' as const,
      is_active: true,
    },
    role: 'storekeeper' as const,
  },
}))

vi.mock('sonner', () => ({
  toast: {
    success: mocks.toastSuccess,
  },
}))

vi.mock('../api', () => ({
  changePassword: mocks.changePassword,
}))

vi.mock('../useAuth', () => ({
  useAuth: () => mocks.auth,
}))

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.changePassword.mockReset()
  })

  it('renders account details for the signed-in user', () => {
    render(<ProfilePage />)

    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument()
    expect(screen.getByText('Warehouse Keeper')).toBeInTheDocument()
    expect(screen.getByText('keeper')).toBeInTheDocument()
    expect(screen.getByText('keeper@example.com')).toBeInTheDocument()
    expect(screen.getByText('Storekeeper')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
  })

  it('validates required fields, length, mismatch, and matching current password', async () => {
    const user = userEvent.setup()
    render(<ProfilePage />)

    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('Current password is required.')).toBeInTheDocument()
    expect(screen.getByText('New password must be at least 10 characters.')).toBeInTheDocument()
    expect(screen.getByText('Confirm your new password.')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Current password/), 'Old-password-123')
    await user.type(screen.getByLabelText(/^New password/), 'Old-password-123')
    await user.type(screen.getByLabelText(/Confirm new password/), 'Different-123')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByText('New password must differ from current password.')).toBeInTheDocument()
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    expect(mocks.changePassword).not.toHaveBeenCalled()
  })

  it('maps backend field errors for old_password and new_password', async () => {
    mocks.changePassword.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: {
          old_password: ['Incorrect password.'],
          new_password: ['This password is too common.'],
        },
        status: 400,
      }),
    )
    const user = userEvent.setup()
    render(<ProfilePage />)

    await user.type(screen.getByLabelText(/Current password/), 'Wrong-pass-123')
    await user.type(screen.getByLabelText(/^New password/), 'password1234')
    await user.type(screen.getByLabelText(/Confirm new password/), 'password1234')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByText('Incorrect password.')).toBeInTheDocument()
    expect(screen.getByText('This password is too common.')).toBeInTheDocument()
  })

  it('shows form-level alert for detail, empty-details ApiError, and unexpected errors', async () => {
    const user = userEvent.setup()
    render(<ProfilePage />)

    mocks.changePassword.mockRejectedValueOnce(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: { detail: ['Account restriction.'] },
        status: 400,
      }),
    )
    await user.type(screen.getByLabelText(/Current password/), 'Old-password-123')
    await user.type(screen.getByLabelText(/^New password/), 'New-password-456')
    await user.type(screen.getByLabelText(/Confirm new password/), 'New-password-456')
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Account restriction.')

    mocks.changePassword.mockRejectedValueOnce(
      new ApiError({
        code: 'unexpected_error',
        message: 'Server busy.',
        details: {},
        status: 500,
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Server busy.')

    mocks.changePassword.mockRejectedValueOnce(new Error('network'))
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to change password. Please try again.',
    )
  })

  it('locks submit while pending, resets form, and shows success toast on change', async () => {
    let resolveChange!: (value: { code: string; message: string }) => void
    mocks.changePassword.mockImplementation(
      () => new Promise((resolve) => { resolveChange = resolve }),
    )
    const user = userEvent.setup()
    render(<ProfilePage />)

    const oldInput = screen.getByLabelText(/Current password/)
    const newInput = screen.getByLabelText(/^New password/)
    const confirmInput = screen.getByLabelText(/Confirm new password/)

    await user.type(oldInput, 'Old-password-123')
    await user.type(newInput, 'New-password-456')
    await user.type(confirmInput, 'New-password-456')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(screen.getByRole('button', { name: 'Updating...' })).toBeDisabled()
    expect(mocks.changePassword).toHaveBeenCalledWith({
      old_password: 'Old-password-123',
      new_password: 'New-password-456',
    })

    resolveChange({ code: 'ok', message: 'Password changed.' })

    await waitFor(() => {
      expect(mocks.toastSuccess).toHaveBeenCalledWith('Password changed.')
    })
    expect(oldInput).toHaveValue('')
    expect(newInput).toHaveValue('')
    expect(confirmInput).toHaveValue('')
  })
})

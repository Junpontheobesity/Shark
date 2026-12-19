import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/types/auth'
import { LoginPage } from './LoginPage'

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
}))

vi.mock('../useAuth', () => ({
  useAuth: () => ({
    login: mocks.login,
  }),
}))

function renderLoginPage() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    mocks.login.mockReset()
  })

  it('uses light translucent input surfaces', () => {
    renderLoginPage()

    expect(screen.getByLabelText('Username')).toHaveClass('bg-black/25')
    expect(screen.getByLabelText('Password')).toHaveClass('bg-black/25')
  })

  it('lets users reveal and hide the password', async () => {
    renderLoginPage()

    const password = screen.getByLabelText('Password')
    await userEvent.type(password, 'secret-password')

    expect(password).toHaveAttribute('type', 'password')

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))

    expect(password).toHaveAttribute('type', 'text')
    const hidePassword = screen.getByRole('button', { name: 'Hide password' })
    expect(hidePassword).toBeInTheDocument()
    expect(hidePassword).toHaveClass('size-11')

    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))

    expect(password).toHaveAttribute('type', 'password')
  })

  it('shows pending feedback without changing the submit control size', async () => {
    mocks.login.mockImplementation(
      () => new Promise(() => undefined),
    )
    renderLoginPage()

    await userEvent.type(screen.getByLabelText('Username'), 'admin')
    await userEvent.type(screen.getByLabelText('Password'), 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByRole('button', { name: 'Signing in...' })).toBeDisabled()
  })

  it('shows required username and password errors', async () => {
    renderLoginPage()

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Username is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
  })

  it('shows a clear wrong-password error', async () => {
    mocks.login.mockRejectedValue(
      new ApiError({
        code: 'not_authenticated',
        message: 'Invalid username or password.',
        details: {},
      }),
    )
    renderLoginPage()

    await userEvent.type(screen.getByLabelText('Username'), 'admin')
    await userEvent.type(
      screen.getByLabelText('Password'),
      'Strong-owner-password-42',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByText('Invalid username or password.'),
    ).toBeInTheDocument()
  })

  it('maps field details to login fields', async () => {
    mocks.login.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: {
          username: ['Username is not valid.'],
          password: ['Password is not valid.'],
        },
      }),
    )
    renderLoginPage()

    await userEvent.type(screen.getByLabelText('Username'), 'a')
    await userEvent.type(screen.getByLabelText('Password'), 'bad')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(screen.getByText('Username is not valid.')).toBeInTheDocument()
      expect(screen.getByText('Password is not valid.')).toBeInTheDocument()
    })
  })
})

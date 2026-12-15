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

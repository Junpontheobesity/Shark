import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/apiClient'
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

function renderLoginFlow() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    mocks.login.mockReset()
  })

  it('uses clean high-contrast console input surfaces', () => {
    renderLoginPage()

    expect(screen.getByLabelText('Username')).toHaveClass('bg-surface')
    expect(screen.getByLabelText('Password')).toHaveClass('bg-surface')
  })

  it('shows compact SHARK identity above the Login heading', () => {
    renderLoginPage()

    expect(screen.getByText('SHARK')).toBeInTheDocument()
    expect(screen.getByText('INVENTORY MANAGEMENT')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })

  it('renders the SHARK sign-in form without unsupported demo actions', () => {
    renderLoginPage()

    const loginSection = screen.getByRole('region', { name: 'Login' })
    expect(loginSection).toContainElement(screen.getByLabelText('Username'))
    expect(loginSection).toContainElement(screen.getByLabelText('Password'))
    expect(loginSection).toContainElement(
      screen.getByRole('button', { name: 'Sign in' }),
    )
    expect(screen.queryByRole('textbox', { name: 'Email' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /forgot password|google|facebook|apple/i }),
    ).not.toBeInTheDocument()
  })

  it('provides stronger input boundaries and reduced-motion-safe controls', () => {
    renderLoginPage()

    const username = screen.getByLabelText('Username')
    const password = screen.getByLabelText('Password')
    const submit = screen.getByRole('button', { name: 'Sign in' })

    expect(username).toHaveClass('border-border-strong')
    expect(password).toHaveClass('border-border-strong')
    expect(username).toHaveClass('motion-reduce:transition-none')
    expect(password).toHaveClass('motion-reduce:transition-none')
    expect(submit).toHaveClass('motion-reduce:transform-none')
  })

  it('keeps the login controls in a logical keyboard tab order', async () => {
    renderLoginPage()

    await userEvent.tab()
    expect(screen.getByLabelText('Username')).toHaveFocus()

    await userEvent.tab()
    expect(screen.getByLabelText('Password')).toHaveFocus()

    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveFocus()

    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveFocus()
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

  it('wraps long server field errors', async () => {
    const message = 'X'.repeat(180)
    mocks.login.mockRejectedValue(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: { username: [message] },
      }),
    )
    renderLoginPage()

    await userEvent.type(screen.getByLabelText('Username'), 'bad-user')
    await userEvent.type(screen.getByLabelText('Password'), 'not-a-real-password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText(message)).toHaveClass('break-words')
  })

  it('wraps long form-level server errors', async () => {
    const message = 'The server rejected this sign-in request. '.repeat(8)
    mocks.login.mockRejectedValue(
      new ApiError({
        code: 'not_authenticated',
        message,
        details: {},
      }),
    )
    renderLoginPage()

    await userEvent.type(screen.getByLabelText('Username'), 'bad-user')
    await userEvent.type(screen.getByLabelText('Password'), 'not-a-real-password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveClass('break-words')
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

  it('navigates to the dashboard after a successful login', async () => {
    mocks.login.mockResolvedValue(undefined)
    renderLoginFlow()

    await userEvent.type(screen.getByLabelText('Username'), 'admin')
    await userEvent.type(screen.getByLabelText('Password'), 'Strong-owner-password-42')
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('maps validation details and throttled responses to visible errors', async () => {
    mocks.login.mockRejectedValueOnce(
      new ApiError({
        code: 'validation_error',
        message: 'Validation error.',
        details: { username: ['Username is required.'] },
      }),
    )
    renderLoginPage()

    await userEvent.type(screen.getByLabelText('Username'), 'admin')
    await userEvent.type(screen.getByLabelText('Password'), 'Strong-owner-password-42')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Username is required.')).toBeInTheDocument()

    mocks.login.mockRejectedValueOnce(
      new ApiError({
        code: 'throttled',
        message: 'Too many login attempts. Please try again.',
        details: {},
      }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(
      await screen.findByText('Too many login attempts. Please try again.'),
    ).toBeInTheDocument()
  })

  it('shows a generic form error for unexpected login failures', async () => {
    mocks.login.mockRejectedValue(new Error('network unavailable'))
    renderLoginPage()

    await userEvent.type(screen.getByLabelText('Username'), 'admin')
    await userEvent.type(screen.getByLabelText('Password'), 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByText('Unable to sign in. Please try again.'),
    ).toBeInTheDocument()
  })
})

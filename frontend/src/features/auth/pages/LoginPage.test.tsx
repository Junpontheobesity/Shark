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

  it('renders a viewport-locked split screen with a full-bleed /san.gif left panel', () => {
    renderLoginPage()

    const media = screen.getByAltText('SHARK warehouse operations visual')
    expect(media).toHaveAttribute('src', '/san.gif')
    expect(media).toHaveClass('w-full', 'h-full', 'object-cover')

    const mediaWrapper = media.parentElement
    expect(mediaWrapper).toHaveClass('overflow-hidden', 'w-full', 'lg:h-full')
    expect(mediaWrapper).not.toHaveClass('rounded-xl', 'shadow-2xl')

    const splitContainer = mediaWrapper?.parentElement
    expect(splitContainer).toHaveClass(
      'lg:grid',
      'lg:grid-cols-2',
      'lg:h-screen',
      'lg:overflow-hidden',
    )

    expect(
      screen.queryByRole('region', { name: 'SHARK platform overview' }),
    ).not.toBeInTheDocument()
    expect(document.querySelector('.auth-dark-grid')).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Intelligent Warehouse Operations, At Scale\./i),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Trusted by 500\+ global distribution centers\./i),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('INVENTORY MANAGEMENT')).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Live Warehouse Activity|Stock Health/i),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('GIF')).not.toBeInTheDocument()
  })

  it('uses clean high-contrast console input surfaces', () => {
    renderLoginPage()

    expect(screen.getByLabelText('Username or Email Address')).toHaveClass(
      'bg-surface',
    )
    expect(screen.getByLabelText('Password')).toHaveClass('bg-surface')
  })

  it('shows SHARK identity, Internal badge, Welcome back heading, and quiet panel footer', () => {
    renderLoginPage()

    const loginSection = screen.getByRole('region', { name: 'Welcome back' })
    expect(screen.getAllByText('SHARK')).toHaveLength(1)
    expect(screen.getByText('WAREHOUSE CONSOLE')).toBeInTheDocument()
    expect(loginSection).toContainElement(screen.getByText('Internal'))
    expect(
      screen.getByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument()
    const adminHelp = screen.getByText(
      'Need access? Contact your Warehouse Administrator',
    )
    expect(loginSection).toContainElement(adminHelp)

    const footer = screen.getByRole('contentinfo')
    const authorizedText = screen.getByText(
      'SHARK Inventory Management • Authorized Personnel Only',
    )
    expect(footer).toContainElement(authorizedText)
    expect(loginSection).not.toContainElement(authorizedText)

    const rightPanel = footer.parentElement
    expect(rightPanel).toHaveClass('auth-canvas-grid', 'lg:border-l')
  })

  it('renders the sign-in form without unsupported SSO, passkey, or forgot password controls', () => {
    renderLoginPage()

    const loginSection = screen.getByRole('region', { name: 'Welcome back' })
    expect(loginSection).toHaveClass(
      'rounded-2xl',
      'border',
      'border-t-2',
      'border-t-accent',
    )
    expect(loginSection).toContainElement(
      screen.getByLabelText('Username or Email Address'),
    )
    expect(loginSection).toContainElement(screen.getByLabelText('Password'))
    expect(loginSection).toContainElement(
      screen.getByRole('checkbox', { name: 'Keep me signed in' }),
    )
    expect(loginSection).toContainElement(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )
    expect(
      screen.queryByRole('button', {
        name: /forget password|forgot password|single sign-on|sso|passkey|google|facebook|apple/i,
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Forget password|Single Sign-On|Passkey|Enterprise/i),
    ).not.toBeInTheDocument()
  })

  it('provides stronger input boundaries and reduced-motion-safe controls', () => {
    renderLoginPage()

    const username = screen.getByLabelText('Username or Email Address')
    const password = screen.getByLabelText('Password')
    const submit = screen.getByRole('button', { name: 'Sign in to Console' })

    expect(username).toHaveClass('border-border-strong', 'hover:border-border-hover')
    expect(password).toHaveClass('border-border-strong', 'hover:border-border-hover')
    expect(username).toHaveClass('motion-reduce:transition-none')
    expect(password).toHaveClass('motion-reduce:transition-none')
    expect(submit).toHaveClass('motion-reduce:transform-none')
  })

  it('keeps the login controls in a logical keyboard tab order', async () => {
    renderLoginPage()

    await userEvent.tab()
    expect(screen.getByLabelText('Username or Email Address')).toHaveFocus()

    await userEvent.tab()
    expect(screen.getByLabelText('Password')).toHaveFocus()

    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveFocus()

    await userEvent.tab()
    expect(
      screen.getByRole('checkbox', { name: 'Keep me signed in' }),
    ).toHaveFocus()

    await userEvent.tab()
    expect(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    ).toHaveFocus()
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

  it('defaults Keep me signed in to checked and passes the selected value to login', async () => {
    mocks.login.mockResolvedValue(undefined)
    renderLoginFlow()

    const checkbox = screen.getByRole('checkbox', {
      name: 'Keep me signed in',
    })
    expect(checkbox).toBeChecked()

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'admin',
    )
    await userEvent.type(
      screen.getByLabelText('Password'),
      'Strong-owner-password-42',
    )
    await userEvent.click(checkbox)
    expect(checkbox).not.toBeChecked()

    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )

    await waitFor(() => {
      expect(mocks.login).toHaveBeenCalledWith(
        'admin',
        'Strong-owner-password-42',
        false,
      )
    })
  })

  it('shows pending feedback without changing the submit control size', async () => {
    mocks.login.mockImplementation(() => new Promise(() => undefined))
    renderLoginPage()

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'admin',
    )
    await userEvent.type(screen.getByLabelText('Password'), 'password')
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )

    expect(screen.getByRole('button', { name: 'Signing in...' })).toBeDisabled()
  })

  it('shows required username and password errors', async () => {
    renderLoginPage()

    fireEvent.click(screen.getByRole('button', { name: 'Sign in to Console' }))

    expect(
      await screen.findByText('Username is required.'),
    ).toBeInTheDocument()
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

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'admin',
    )
    await userEvent.type(
      screen.getByLabelText('Password'),
      'Strong-owner-password-42',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )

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

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'bad-user',
    )
    await userEvent.type(
      screen.getByLabelText('Password'),
      'not-a-real-password',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )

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

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'bad-user',
    )
    await userEvent.type(
      screen.getByLabelText('Password'),
      'not-a-real-password',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )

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

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'a',
    )
    await userEvent.type(screen.getByLabelText('Password'), 'bad')
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )

    await waitFor(() => {
      expect(screen.getByText('Username is not valid.')).toBeInTheDocument()
      expect(screen.getByText('Password is not valid.')).toBeInTheDocument()
    })
  })

  it('navigates to the dashboard after a successful login with rememberDevice true', async () => {
    mocks.login.mockResolvedValue(undefined)
    renderLoginFlow()

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'admin',
    )
    await userEvent.type(
      screen.getByLabelText('Password'),
      'Strong-owner-password-42',
    )
    await userEvent.keyboard('{Enter}')

    expect(
      await screen.findByRole('heading', { name: 'Dashboard' }),
    ).toBeInTheDocument()
    expect(mocks.login).toHaveBeenCalledWith(
      'admin',
      'Strong-owner-password-42',
      true,
    )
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

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'admin',
    )
    await userEvent.type(
      screen.getByLabelText('Password'),
      'Strong-owner-password-42',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )
    expect(
      await screen.findByText('Username is required.'),
    ).toBeInTheDocument()

    mocks.login.mockRejectedValueOnce(
      new ApiError({
        code: 'throttled',
        message: 'Too many login attempts. Please try again.',
        details: {},
      }),
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )
    expect(
      await screen.findByText('Too many login attempts. Please try again.'),
    ).toBeInTheDocument()
  })

  it('shows a generic form error for unexpected login failures', async () => {
    mocks.login.mockRejectedValue(new Error('network unavailable'))
    renderLoginPage()

    await userEvent.type(
      screen.getByLabelText('Username or Email Address'),
      'admin',
    )
    await userEvent.type(screen.getByLabelText('Password'), 'password')
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to Console' }),
    )

    expect(
      await screen.findByText('Unable to sign in. Please try again.'),
    ).toBeInTheDocument()
  })
})

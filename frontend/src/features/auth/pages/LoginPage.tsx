import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
} from 'lucide-react'
import { Spinner } from '@/components/shared/Spinner'
import { ApiError } from '@/lib/apiClient'
import { useAuth } from '../useAuth'
import { loginSchema, type LoginFormValues } from '../schemas'

function detailMessage(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null
  }
  return value ?? null
}

function SharkLogoMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M16.5 7.5H10.5C8.84 7.5 7.5 8.62 7.5 10C7.5 11.38 8.84 12.2 10.5 12.2H13.5C15.16 12.2 16.5 13.02 16.5 14.4C16.5 15.78 15.16 16.9 13.5 16.9H7.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17.5" cy="7.5" r="1.25" fill="currentColor" opacity="0.65" />
    </svg>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [rememberDevice, setRememberDevice] = useState(true)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  })

  async function submit(values: LoginFormValues) {
    setFormError(null)
    try {
      await login(values.username.trim(), values.password, rememberDevice)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        const usernameError = detailMessage(error.details.username)
        const passwordError = detailMessage(error.details.password)
        if (usernameError) {
          setError('username', { type: 'server', message: usernameError })
        }
        if (passwordError) {
          setError('password', { type: 'server', message: passwordError })
        }
        if (!usernameError && !passwordError) {
          setFormError(detailMessage(error.details.detail) ?? error.message)
        }
      } else {
        setFormError('Unable to sign in. Please try again.')
      }
    }
  }

  return (
    <div className="grid min-h-svh w-full grid-cols-1 lg:grid lg:grid-cols-2 lg:h-screen lg:overflow-hidden">
      <div className="h-56 w-full overflow-hidden sm:h-72 lg:h-full">
        <img
          src="/san.gif"
          alt="SHARK warehouse operations visual"
          className="block h-full w-full object-cover"
        />
      </div>

      <div className="auth-canvas-grid relative z-10 flex flex-col px-4 py-6 sm:px-8 lg:h-full lg:border-l lg:border-border-strong/70 lg:px-10 lg:py-6 lg:shadow-[-12px_0_32px_-16px_rgba(15,32,41,0.35)]">
        <div className="flex flex-1 items-center justify-center py-4 lg:py-0">
          <section
            aria-labelledby="login-heading"
            className="w-full max-w-md rounded-2xl border border-border border-t-2 border-t-accent bg-surface p-6 text-foreground shadow-[0_18px_40px_-24px_rgba(27,52,61,0.22),0_4px_12px_-4px_rgba(27,52,61,0.08)] sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <div
                className="flex items-center gap-3"
                aria-label="SHARK Warehouse Console"
              >
                <div
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm"
                >
                  <SharkLogoMark className="size-6" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-none tracking-[0.14em] text-foreground">
                    SHARK
                  </p>
                  <p className="mt-1 text-[0.625rem] font-semibold leading-none tracking-[0.14em] text-muted">
                    WAREHOUSE CONSOLE
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-[0.6875rem] font-medium text-secondary">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-in-stock"
                />
                <span>Internal</span>
              </span>
            </div>

          <h1
            id="login-heading"
            className="mt-7 text-2xl font-bold tracking-tight text-foreground"
          >
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-secondary">
            Sign in to your SHARK warehouse console to continue
          </p>

          <form
            className="mt-6 space-y-4"
            onSubmit={handleSubmit(submit)}
            noValidate
          >
            {formError && (
              <div
                role="alert"
                className="break-words rounded-lg border border-out-of-stock-border bg-out-of-stock-bg px-3.5 py-2.5 text-sm text-out-of-stock"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="username"
                className="block text-xs font-medium text-secondary"
              >
                Username or Email Address
              </label>
              <div className="relative mt-1.5">
                <UserRound
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                />
                <input
                  id="username"
                  type="text"
                  placeholder="Enter your username or email"
                  autoComplete="username"
                  aria-invalid={Boolean(errors.username)}
                  aria-describedby={
                    errors.username ? 'username-error' : undefined
                  }
                  className="block h-11 w-full rounded-lg border border-border-strong bg-surface pl-9 pr-3 text-sm text-foreground outline-none transition-colors duration-150 placeholder:text-muted hover:border-border-hover focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15 motion-reduce:transition-none"
                  {...register('username')}
                />
              </div>
              {errors.username && (
                <p
                  id="username-error"
                  className="mt-1.5 break-words text-xs font-medium text-destructive"
                >
                  {errors.username.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-secondary"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <LockKeyhole
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? 'password-error' : undefined
                  }
                  className="block h-11 w-full rounded-lg border border-border-strong bg-surface pl-9 pr-12 text-sm text-foreground outline-none transition-colors duration-150 placeholder:text-muted hover:border-border-hover focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15 motion-reduce:transition-none"
                  {...register('password')}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="size-4" />
                  ) : (
                    <Eye aria-hidden="true" className="size-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p
                  id="password-error"
                  className="mt-1.5 break-words text-xs font-medium text-destructive"
                >
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="pt-0.5">
              <label
                htmlFor="keep-signed-in"
                className="inline-flex cursor-pointer select-none items-center gap-2.5 text-sm text-secondary"
              >
                <input
                  id="keep-signed-in"
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(event) =>
                    setRememberDevice(event.currentTarget.checked)
                  }
                  className="size-4 rounded border-border-strong accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                <span>Keep me signed in</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting || undefined}
              aria-label={
                isSubmitting ? 'Signing in...' : 'Sign in to Console'
              }
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white outline-none transition-colors duration-150 hover:bg-primary-hover active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none"
            >
              {isSubmitting ? (
                <span
                  className="inline-flex items-center justify-center gap-2"
                  role="status"
                  aria-label="Signing in..."
                >
                  <Spinner decorative className="size-4 text-white" />
                  <span>Signing in...</span>
                </span>
              ) : (
                <>
                  <span>Sign in to Console</span>
                  <ChevronRight aria-hidden="true" className="size-4" />
                </>
              )}
            </button>
          </form>

            <p className="mt-6 border-t border-border pt-4 text-center text-xs font-medium text-secondary">
              Need access? Contact your Warehouse Administrator
            </p>
          </section>
        </div>

        <footer className="pt-4 text-center">
          <p className="text-[0.6875rem] text-muted">
            SHARK Inventory Management • Authorized Personnel Only
          </p>
        </footer>
      </div>
    </div>
  )
}

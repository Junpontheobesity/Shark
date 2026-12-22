import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react'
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

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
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
      await login(values.username.trim(), values.password)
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
    <section aria-labelledby="login-heading" className="text-foreground">
      <div
        className="mb-6 flex items-center gap-3"
        aria-label="SHARK Inventory Management"
      >
        <div
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white"
        >
          S
        </div>
        <div>
          <p className="text-sm font-bold leading-none tracking-[0.14em] text-foreground">
            SHARK
          </p>
          <p className="mt-1 text-[0.625rem] font-semibold leading-none tracking-[0.14em] text-muted">
            INVENTORY MANAGEMENT
          </p>
        </div>
      </div>
      <h1
        id="login-heading"
        className="text-xl font-semibold tracking-tight text-foreground"
      >
        Login
      </h1>
      <p className="mt-1 text-sm text-secondary">
        Sign in to your SHARK warehouse console.
      </p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit(submit)} noValidate>
        {formError && (
          <div
            role="alert"
            className="break-words rounded-md border border-out-of-stock-border bg-out-of-stock-bg px-3 py-2.5 text-sm text-out-of-stock"
          >
            {formError}
          </div>
        )}

        <div>
          <label htmlFor="username" className="block text-xs font-medium text-secondary">
            Username
          </label>
          <div className="relative mt-1.5">
            <UserRound
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <input
              id="username"
              type="text"
              placeholder="Enter username"
              autoComplete="username"
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? 'username-error' : undefined}
              className="block h-10 w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-sm text-foreground outline-none transition-colors duration-150 placeholder:text-muted hover:border-slate-400 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15 motion-reduce:transition-none"
              {...register('username')}
            />
          </div>
          {errors.username && (
            <p id="username-error" className="mt-1.5 break-words text-xs font-medium text-destructive">
              {errors.username.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-medium text-secondary">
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
              placeholder="Enter password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className="block h-10 w-full rounded-md border border-border-strong bg-surface pl-9 pr-12 text-sm text-foreground outline-none transition-colors duration-150 placeholder:text-muted hover:border-slate-400 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15 motion-reduce:transition-none"
              {...register('password')}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" className="size-4" />
              ) : (
                <Eye aria-hidden="true" className="size-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className="mt-1.5 break-words text-xs font-medium text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting || undefined}
          aria-label={isSubmitting ? 'Signing in...' : 'Sign in'}
          className="mt-2 h-10 w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-white outline-none transition-colors duration-150 hover:bg-primary-hover active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center justify-center gap-2" role="status" aria-label="Signing in...">
              <Spinner decorative className="size-4 text-white" />
              <span>Signing in...</span>
            </span>
          ) : 'Sign in'}
        </button>
      </form>
    </section>
  )
}

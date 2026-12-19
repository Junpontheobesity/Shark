import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react'
import { Spinner } from '@/components/ui/xevrion-loader-set'
import { ApiError } from '@/types/auth'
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
    <div className="text-white">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Login</h1>
      <p className="mt-2 text-sm text-slate-200">
        Sign in to your SHARK account.
      </p>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit(submit)} noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-300/60 bg-red-950/70 px-3 py-2.5 text-sm text-red-100"
          >
            {formError}
          </div>
        )}

        <div>
          <label htmlFor="username" className="block text-sm font-medium text-slate-100">
            Username
          </label>
          <div className="relative mt-1.5">
            <UserRound
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-300"
            />
            <input
              id="username"
              type="text"
              autoComplete="username"
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? 'username-error' : undefined}
              className="block h-11 w-full rounded-lg border border-white/30 bg-black/25 pl-10 pr-3 text-sm text-white outline-none transition duration-150 placeholder:text-slate-400 hover:border-white/50 focus:border-white/70 focus:ring-2 focus:ring-white/20"
              {...register('username')}
            />
          </div>
          {errors.username && (
            <p id="username-error" className="mt-1.5 text-sm text-red-200">
              {errors.username.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-100">
            Password
          </label>
          <div className="relative mt-1.5">
            <LockKeyhole
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-300"
            />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className="block h-11 w-full rounded-lg border border-white/30 bg-black/25 pl-10 pr-12 text-sm text-white outline-none transition duration-150 placeholder:text-slate-400 hover:border-white/50 focus:border-white/70 focus:ring-2 focus:ring-white/20"
              {...register('password')}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-slate-200 outline-none transition duration-150 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/30"
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" className="size-4" />
              ) : (
                <Eye aria-hidden="true" className="size-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className="mt-1.5 text-sm text-red-200">
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting || undefined}
          aria-label={isSubmitting ? 'Signing in...' : 'Sign in'}
          className="h-11 w-full rounded-lg border border-white/70 bg-white px-4 py-2 text-sm font-semibold text-slate-950 shadow-sm outline-none transition duration-150 hover:bg-slate-100 active:translate-y-px active:bg-slate-200 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center justify-center gap-2" role="status" aria-label="Signing in...">
              <Spinner decorative className="size-4 text-slate-950" />
              <span>Signing in...</span>
            </span>
          ) : 'Sign in'}
        </button>
      </form>
    </div>
  )
}

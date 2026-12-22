import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'

export function NotFoundPage() {
  const { isAuthenticated } = useAuth()

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-8 text-foreground">
      <section
        aria-labelledby="not-found-heading"
        className="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center shadow-sm"
      >
        <p className="font-mono text-sm font-semibold tracking-widest text-muted">
          404
        </p>
        <h1
          id="not-found-heading"
          className="mt-2 text-2xl font-semibold tracking-tight text-foreground"
        >
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-secondary">
          The page you requested does not exist or may have moved.
        </p>
        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {isAuthenticated ? 'Back to dashboard' : 'Go to login'}
        </Link>
      </section>
    </main>
  )
}

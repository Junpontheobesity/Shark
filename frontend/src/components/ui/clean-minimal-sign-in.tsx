import type { ReactNode } from 'react'

export interface CleanMinimalSignInProps {
  children: ReactNode
}

export function CleanMinimalSignIn({ children }: CleanMinimalSignInProps) {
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
      {children}
    </section>
  )
}

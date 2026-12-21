import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <main className="auth-canvas-grid relative isolate flex min-h-svh items-center justify-center overflow-x-hidden overflow-y-auto px-4 py-8">
      <section className="glass-popover relative z-10 w-full max-w-sm rounded-xl border border-glass-border p-6 shadow-sm sm:max-w-md sm:p-7">
        <Outlet />
      </section>
    </main>
  )
}

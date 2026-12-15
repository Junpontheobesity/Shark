import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <main className="min-h-svh bg-slate-50 px-4 py-8 flex items-center justify-center">
      <section className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6">
        <Outlet />
      </section>
    </main>
  )
}

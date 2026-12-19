import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-slate-950 px-4 py-8">
      <img
        src="/bg_login.gif"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 h-dvh w-full object-cover object-center motion-reduce:hidden"
      />
      <section
        className="relative z-10 w-full max-w-md rounded-2xl border border-white/30 p-6 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.55)]"
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.40)',
          backdropFilter: 'blur(5px)',
          WebkitBackdropFilter: 'blur(5px)',
          textShadow: '0 1px 3px rgba(0, 0, 0, 0.95)',
        }}
      >
        <Outlet />
      </section>
    </main>
  )
}

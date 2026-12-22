import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <main className="min-h-svh w-full overflow-x-hidden bg-background lg:h-screen lg:overflow-hidden">
      <Outlet />
    </main>
  )
}

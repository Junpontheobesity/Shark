import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'

interface NavigationItem {
  label: string
  to: string
}

function NavigationLinks({
  items,
  onNavigate,
}: {
  items: NavigationItem[]
  onNavigate?: () => void
}) {
  return (
    <nav aria-label="Primary" className="space-y-1">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `block rounded-md px-3 py-2 text-sm font-medium ${
              isActive
                ? 'bg-slate-200 text-slate-950'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const navigate = useNavigate()
  const drawerRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { user, role, logout } = useAuth()
  const navigation: NavigationItem[] = [
    { label: 'Overview', to: '/dashboard' },
    { label: 'Products', to: '/products' },
    { label: 'Categories', to: '/categories' },
    { label: 'Suppliers', to: '/suppliers' },
    { label: 'Purchase orders', to: '/purchase-orders' },
    { label: 'Issue stock', to: '/stock/issue' },
    { label: 'Stock history', to: '/stock/history' },
    { label: 'Reports', to: '/reports' },
    ...(role === 'admin' ? [{ label: 'Users', to: '/users' }] : []),
  ]

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    if (!drawerOpen) return

    const previousOverflow = document.body.style.overflow
    const menuButton = menuButtonRef.current
    document.body.style.overflow = 'hidden'

    const drawer = drawerRef.current
    const focusable = drawer?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    focusable?.[0]?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDrawerOpen(false)
        return
      }

      if (event.key !== 'Tab' || !drawer) return
      const items = drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      menuButton?.focus()
    }
  }, [drawerOpen])

  return (
    <div className="min-h-svh bg-slate-50 text-slate-950">
      <a
        href="#main-content"
        className="sr-only fixed left-3 top-3 z-[70] rounded-md bg-slate-950 px-4 py-3 text-sm font-medium text-white focus:not-sr-only"
      >
        Skip to main content
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-slate-200 bg-white p-4 md:block">
        <div className="mb-6 px-3 text-base font-semibold">SHARK</div>
        <NavigationLinks
          items={navigation}
          onNavigate={() => setDrawerOpen(false)}
        />
      </aside>

      <div className="md:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4">
          <button
            type="button"
            ref={menuButtonRef}
            aria-label="Open navigation"
            className="h-11 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 md:hidden"
            onClick={() => setDrawerOpen(true)}
          >
            Menu
          </button>
          <span className="text-sm font-semibold md:hidden">SHARK</span>
          <div className="flex items-center gap-2">
            {user && (
              <span className="hidden text-right text-xs text-slate-600 sm:block">
                <span className="block font-medium text-slate-950">
                  {user.full_name || user.username}
                </span>
                {role}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              Log out
            </button>
          </div>
        </header>

        {drawerOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div
              aria-label="Close navigation overlay"
              aria-hidden="true"
              className="absolute inset-0 bg-slate-950/30"
              onClick={() => setDrawerOpen(false)}
            />
            <div
              ref={drawerRef}
              role="dialog"
              aria-label="Navigation"
              aria-modal="true"
              className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-slate-200 bg-white p-4"
            >
              <div className="mb-6 flex items-center justify-between">
                <span className="text-base font-semibold">SHARK</span>
                <button
                  type="button"
                  aria-label="Close navigation"
                  className="h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                  onClick={() => setDrawerOpen(false)}
                >
                  Close
                </button>
              </div>
              <NavigationLinks items={navigation} />
            </div>
          </div>
        )}

        <main id="main-content" className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

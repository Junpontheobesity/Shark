import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { Spinner } from '@/components/ui/xevrion-loader-set'
import { RouteTransition } from '@/components/RouteTransition'
import {
  getNavigationGroups,
  getNavigationItems,
  type NavigationItem,
} from './navigationConfig'
import type { AuthRole } from '@/types/auth'
import { motion, useReducedMotion } from 'motion/react'
import { DesktopSidebar } from './DesktopSidebar'

export const DESKTOP_SIDEBAR_COLLAPSED_KEY = 'shark.desktop-sidebar.collapsed'

function readDesktopSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(DESKTOP_SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

function NavigationLinks({
  items,
  onNavigate,
  role,
}: {
  items: readonly NavigationItem[]
  onNavigate?: () => void
  role: AuthRole | null
}) {
  const roleFilteredGroups = getNavigationGroups(role)

  return (
    <nav aria-label="Primary" className="space-y-5">
      {roleFilteredGroups.map((group) => {
        const sectionItems = items.filter((item) => item.group === group.id)
        if (sectionItems.length === 0) return null

        return (
          <div key={group.id}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-300">
              {group.label}
            </p>
            <div className="space-y-1">
              {sectionItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                        isActive
                          ? 'bg-white text-primary'
                          : 'text-slate-200 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          aria-hidden="true"
                          className="size-4 shrink-0"
                          strokeWidth={isActive ? 2.25 : 2}
                        />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {isActive && (
                          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                        )}
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        )
      })}
    </nav>
  )
}

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(
    readDesktopSidebarCollapsed,
  )
  const [isDesktop, setIsDesktop] = useState(() =>
    window.matchMedia('(min-width: 768px)').matches,
  )
  const reduceMotion = useReducedMotion()
  const navigate = useNavigate()
  const drawerRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { user, role, logout } = useAuth()
  const navigation = getNavigationItems(role)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)')
    function updateDesktop(value: MediaQueryListEvent | MediaQueryList) {
      setIsDesktop(value.matches)
    }
    updateDesktop(mediaQuery)
    mediaQuery.addEventListener('change', updateDesktop)
    return () => mediaQuery.removeEventListener('change', updateDesktop)
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(
        DESKTOP_SIDEBAR_COLLAPSED_KEY,
        String(desktopSidebarCollapsed),
      )
    } catch {
      // The preference is optional when browser storage is unavailable.
    }
  }, [desktopSidebarCollapsed])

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
    <div className="min-h-svh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only fixed left-3 top-3 z-[70] rounded-md bg-primary px-4 py-3 text-sm font-medium text-white focus:not-sr-only"
      >
        Skip to main content
      </a>
      <DesktopSidebar
        role={role}
        user={user}
        collapsed={desktopSidebarCollapsed}
        isLoggingOut={loggingOut}
        onToggle={() =>
          setDesktopSidebarCollapsed((collapsed) => !collapsed)
        }
        onLogout={() => void handleLogout()}
      />

      <motion.div
        data-testid="app-layout-content"
        initial={false}
        animate={{
          marginLeft: isDesktop
            ? desktopSidebarCollapsed
              ? 64
              : 240
            : 0,
        }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
        }
        className="min-h-svh"
      >
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface px-4">
          <button
            type="button"
            ref={menuButtonRef}
            aria-label="Open navigation"
            className="inline-flex h-11 items-center gap-2 rounded-md border border-border-strong px-3 text-sm font-medium text-secondary hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu aria-hidden="true" className="size-4" />
            <span>Menu</span>
          </button>
          <div className="flex items-center gap-2 md:hidden">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">
              S
            </div>
            <span className="text-sm font-semibold">SHARK</span>
          </div>
          <div className="flex items-center gap-2 md:hidden">
            {user && (
              <span className="hidden text-right text-xs text-slate-600 sm:block">
                <span className="block font-medium text-foreground">
                  {user.full_name || user.username}
                </span>
                <span className="capitalize">{role}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              aria-busy={loggingOut || undefined}
              aria-label={loggingOut ? 'Logging out...' : 'Log out'}
              className="inline-flex h-11 w-28 items-center justify-center gap-2 rounded-md border border-border-strong px-3 text-sm font-medium text-secondary hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loggingOut ? (
                <span className="inline-flex items-center gap-2" role="status" aria-label="Logging out...">
                  <Spinner decorative className="size-4 text-primary" />
                  <span>Logging out...</span>
                </span>
              ) : (
                <>
                  <LogOut aria-hidden="true" className="size-4" />
                  <span>Log out</span>
                </>
              )}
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
              className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto border-r border-primary-hover bg-primary p-4"
            >
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-md bg-white text-xs font-bold text-primary">
                    S
                  </div>
                  <span className="text-base font-semibold text-white">SHARK</span>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation"
                  className="inline-flex size-11 items-center justify-center rounded-md border border-white/20 text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  onClick={() => setDrawerOpen(false)}
                >
                  <X aria-hidden="true" className="size-4" />
                  <span className="sr-only">Close</span>
                </button>
              </div>
              <NavigationLinks items={navigation} role={role} />
            </div>
          </div>
        )}

        <main id="main-content" className="p-4 sm:p-6">
          <RouteTransition>
            <Outlet />
          </RouteTransition>
        </main>
      </motion.div>
    </div>
  )
}

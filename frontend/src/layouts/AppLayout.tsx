import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronRight,
  LogOut,
  PanelLeft,
  Search,
  UserRound,
  X,
} from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import {
  useDashboardOpenPurchaseOrders,
  useDashboardSummary,
} from '@/features/dashboard/hooks'
import { Spinner } from '@/components/ui/xevrion-loader-set'
import { RouteTransition } from '@/components/RouteTransition'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  getNavigationGroups,
  getNavigationItems,
  type NavigationItem,
} from './navigationConfig'
import type { AuthRole } from '@/types/auth'
import { motion, useReducedMotion } from 'motion/react'
import { DesktopSidebar } from './DesktopSidebar'
import { DESKTOP_SIDEBAR_WIDTHS } from './sidebarSizing'

export const DESKTOP_SIDEBAR_COLLAPSED_KEY = 'shark.desktop-sidebar.collapsed'

function getDaysOverdue(expectedDate: string | null): number | null {
  if (!expectedDate) return null

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expectedDate)
  if (!match) return null

  const expected = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  )
  const today = new Date()
  const todayUtc = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  )
  const days = Math.floor((todayUtc - expected.getTime()) / 86_400_000)

  return days > 0 ? days : null
}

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
            <p className="mb-1.5 px-3 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-slate-300">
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
  const [globalSearch, setGlobalSearch] = useState('')
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(
    readDesktopSidebarCollapsed,
  )
  const [isDesktop, setIsDesktop] = useState(() =>
    window.matchMedia('(min-width: 48rem)').matches,
  )
  const reduceMotion = useReducedMotion()
  const navigate = useNavigate()
  const drawerRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { user, role, logout } = useAuth()
  const navigation = getNavigationItems(role)
  const summary = useDashboardSummary(30)
  const openPurchaseOrders = useDashboardOpenPurchaseOrders()
  const overduePurchaseOrder = openPurchaseOrders.data?.find(
    (purchaseOrder) => purchaseOrder.is_overdue,
  )
  const overdueDays = getDaysOverdue(
    overduePurchaseOrder?.expected_date ?? null,
  )

  function submitGlobalSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const search = globalSearch.trim()
    if (!search) return
    navigate(`/products?search=${encodeURIComponent(search)}`)
  }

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
    const mediaQuery = window.matchMedia('(min-width: 48rem)')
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
        onLogout={() => void handleLogout()}
      />

      <motion.div
        data-testid="app-layout-content"
        initial={false}
        animate={{
          marginLeft: isDesktop
            ? desktopSidebarCollapsed
              ? DESKTOP_SIDEBAR_WIDTHS.collapsed
              : DESKTOP_SIDEBAR_WIDTHS.expanded
            : 0,
        }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
        }
        className="min-h-svh"
      >
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface px-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              ref={menuButtonRef}
              aria-label="toggle sidebar"
              aria-expanded={isDesktop ? !desktopSidebarCollapsed : drawerOpen}
              className="inline-flex size-8 items-center justify-center rounded-md text-secondary hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              onClick={() => {
                if (isDesktop) {
                  setDesktopSidebarCollapsed((collapsed) => !collapsed)
                } else {
                  setDrawerOpen(true)
                }
              }}
            >
              <PanelLeft aria-hidden="true" className="size-4" />
            </button>
            <div className="flex items-center gap-2 md:hidden">
              <div className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">
                S
              </div>
              <span className="text-sm font-semibold">SHARK</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <form
              role="search"
              aria-label="Global search"
              onSubmit={submitGlobalSearch}
              className="hidden md:flex"
            >
              <label htmlFor="global-search" className="sr-only">
                Global search
              </label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
                />
                <input
                  id="global-search"
                  type="search"
                  aria-label="Global search"
                  value={globalSearch}
                  onChange={(event) =>
                    setGlobalSearch(event.currentTarget.value)
                  }
                  placeholder="Search products"
                  className="h-10 w-64 rounded-md border border-border-strong bg-white pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-slate-500 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/10"
                />
              </div>
            </form>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Notifications"
                  className="inline-flex size-10 items-center justify-center rounded-md text-secondary hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Bell aria-hidden="true" className="size-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={8} className="w-72 p-3">
                <p className="text-sm font-semibold text-slate-950">
                  Inventory alerts
                </p>
                {summary.isLoading ? (
                  <p className="mt-2 text-sm text-slate-600">
                    Loading alerts...
                  </p>
                ) : summary.isError ? (
                  <p className="mt-2 text-sm text-red-700">
                    Alerts unavailable.
                  </p>
                ) : summary.data ? (
                  <div className="mt-2 space-y-2 text-sm">
                    <Link
                      to="/products?out_of_stock=true"
                      className="block font-medium text-slate-900 underline-offset-2 hover:underline"
                    >
                      {summary.data.out_of_stock_count} out of stock
                    </Link>
                    <Link
                      to="/products?low_stock=true"
                      className="block font-medium text-slate-900 underline-offset-2 hover:underline"
                    >
                      {summary.data.low_stock_count} low stock
                    </Link>
                    <Link
                      to="/purchase-orders"
                      className="block font-medium text-slate-900 underline-offset-2 hover:underline"
                    >
                      {summary.data.alert_counts.overdue_purchase_orders}{' '}
                      overdue PO
                      {summary.data.alert_counts.overdue_purchase_orders === 1
                        ? ''
                        : 's'}
                    </Link>
                    {overduePurchaseOrder && overdueDays && (
                      <p className="text-xs text-slate-600">
                        {overduePurchaseOrder.po_number} {overdueDays} days
                        overdue
                      </p>
                    )}
                  </div>
                ) : null}
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Open top bar account menu"
                  className="inline-flex h-10 items-center gap-2 rounded-md px-2 text-secondary hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <UserRound aria-hidden="true" className="size-4" />
                  <span className="hidden text-sm font-medium text-slate-700 sm:inline">
                    {user?.username}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={8} className="w-56 p-2">
                {user && (
                  <div className="px-2 py-2">
                    <p className="text-sm font-semibold text-foreground">
                      {user.full_name || user.username}
                    </p>
                    <p className="mt-0.5 text-xs capitalize text-secondary">
                      {role}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  aria-label={loggingOut ? 'Logging out...' : 'Log out'}
                  aria-busy={loggingOut || undefined}
                  className="flex h-11 w-full items-center gap-2 rounded-md px-2 text-sm font-medium text-secondary outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loggingOut ? (
                    <>
                      <Spinner decorative className="size-4" />
                      <span>Logging out...</span>
                    </>
                  ) : (
                    <>
                      <LogOut aria-hidden="true" className="size-4" />
                      <span>Log out</span>
                    </>
                  )}
                </button>
              </PopoverContent>
            </Popover>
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

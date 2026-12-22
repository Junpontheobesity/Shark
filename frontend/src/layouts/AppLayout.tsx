import {
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  LogOut,
  PackageX,
  PanelLeft,
  Search,
  TriangleAlert,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import {
  useDashboardOpenPurchaseOrders,
  useDashboardSummary,
} from '@/features/dashboard/hooks'
import { RoleBadge } from '@/components/RoleBadge'
import { Spinner } from '@/components/ui/xevrion-loader-set'
import { Button } from '@/components/ui/button'
import { RouteTransition } from '@/components/RouteTransition'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  getNavigationGroups,
  getNavigationContext,
  getNavigationItems,
  type NavigationItem,
} from './navigationConfig'
import type { AuthRole } from '@/features/auth/types'
import { motion, useReducedMotion } from 'motion/react'
import {
  LAYOUT_MOTION_TRANSITION,
  REDUCED_MOTION_TRANSITION,
} from '@/lib/animationTiming'
import { DesktopSidebar } from './DesktopSidebar'
import { DESKTOP_SIDEBAR_WIDTHS } from './sidebarSizing'

export const DESKTOP_SIDEBAR_COLLAPSED_KEY = 'shark.desktop-sidebar.collapsed'

function getUserInitials(
  fullName: string | null | undefined,
  username: string | undefined,
): string {
  const nameParts = (fullName?.trim() || username?.trim() || '')
    .split(/\s+/)
    .filter(Boolean)
  if (nameParts.length === 0) return '?'

  const first = nameParts[0][0]
  const last = nameParts.length > 1 ? nameParts[nameParts.length - 1][0] : ''
  return `${first}${last}`.toUpperCase()
}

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

interface NotificationAlertLinkProps {
  href: string
  label: string
  count: number
  description: string
  icon: LucideIcon
  tone: 'critical' | 'warning'
  detail?: string
}

type NotificationAlertCategory =
  | 'out-of-stock'
  | 'low-stock'
  | 'overdue-purchase-orders'

type NotificationAlertFilter = 'all' | NotificationAlertCategory

interface NotificationAlert {
  category: NotificationAlertCategory
  href: string
  label: string
  count: number
  description: string
  icon: LucideIcon
  tone: 'critical' | 'warning'
  detail?: string
}

const notificationFilters: {
  key: NotificationAlertFilter
  label: string
}[] = [
  { key: 'all', label: 'All' },
  { key: 'out-of-stock', label: 'Out of stock' },
  { key: 'low-stock', label: 'Low stock' },
  { key: 'overdue-purchase-orders', label: 'Overdue POs' },
]

function NotificationAlertLink({
  href,
  label,
  count,
  description,
  icon: Icon,
  tone,
  detail,
}: NotificationAlertLinkProps) {
  const toneClasses =
    tone === 'critical'
      ? {
          icon: 'border border-out-of-stock-border bg-out-of-stock-bg text-out-of-stock',
          count: 'border border-out-of-stock-border bg-out-of-stock-bg text-out-of-stock',
        }
      : {
          icon: 'border border-low-stock-border bg-low-stock-bg text-low-stock',
          count: 'border border-low-stock-border bg-low-stock-bg text-low-stock',
        }

  return (
    <Link
      to={href}
      aria-label={
        detail
          ? `${label}: ${count}. ${description}. ${detail}`
          : `${label}: ${count}. ${description}`
      }
      className="group flex min-w-0 items-start gap-3 rounded-md border border-border bg-surface p-2.5 transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        aria-hidden="true"
        className={`flex size-8 shrink-0 items-center justify-center rounded-md ${toneClasses.icon}`}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">{label}</span>
          <span
            className={`inline-flex min-w-6 shrink-0 items-center justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${toneClasses.count}`}
          >
            {count}
          </span>
        </span>
        <span className="mt-0.5 block text-xs leading-4 text-secondary">
          {description}
        </span>
        {detail && (
          <span className="mt-1 block break-words font-mono text-xs font-medium leading-4 text-muted">
            {detail}
          </span>
        )}
      </span>
    </Link>
  )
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
    <nav aria-label="Primary" className="space-y-4">
      {roleFilteredGroups.map((group) => {
        const sectionItems = items.filter((item) => item.group === group.id)
        if (sectionItems.length === 0) return null

        return (
          <div key={group.id}>
            <p className="mb-1.5 px-3 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {sectionItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                        isActive
                          ? 'border border-border bg-surface-hover font-semibold text-foreground'
                          : 'text-secondary hover:bg-surface-hover/70 hover:text-foreground'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          aria-hidden="true"
                          className={`size-4 shrink-0 ${isActive ? 'text-accent' : 'text-muted'}`}
                          strokeWidth={isActive ? 2.25 : 2}
                        />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {isActive && (
                          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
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
  const [selectedNotificationFilter, setSelectedNotificationFilter] =
    useState<NotificationAlertFilter>('all')
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(
    readDesktopSidebarCollapsed,
  )
  const [isDesktop, setIsDesktop] = useState(() =>
    window.matchMedia('(min-width: 48rem)').matches,
  )
  const reduceMotion = useReducedMotion()
  const navigate = useNavigate()
  const location = useLocation()
  const drawerRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const globalSearchInputRef = useRef<HTMLInputElement>(null)
  const { user, role, logout } = useAuth()
  const navigation = getNavigationItems(role)
  const navigationContext = getNavigationContext(location.pathname)
  const summary = useDashboardSummary(30)
  const openPurchaseOrders = useDashboardOpenPurchaseOrders()
  const overduePurchaseOrder = openPurchaseOrders.data?.find(
    (purchaseOrder) => purchaseOrder.is_overdue,
  )
  const overdueDays = getDaysOverdue(
    overduePurchaseOrder?.expected_date ?? null,
  )
  const alertCount =
    summary.data && !summary.isLoading && !summary.isError
      ? summary.data.out_of_stock_count +
        summary.data.low_stock_count +
        summary.data.alert_counts.overdue_purchase_orders
      : 0
  const notificationAlerts: NotificationAlert[] = summary.data
    ? [
          {
            category: 'out-of-stock',
            href: '/products?out_of_stock=true',
            label: 'Out of stock',
            count: summary.data.out_of_stock_count,
            description: 'Products with no available stock',
            icon: PackageX,
            tone: 'critical',
          },
          {
            category: 'low-stock',
            href: '/products?low_stock=true',
            label: 'Low stock',
            count: summary.data.low_stock_count,
            description: 'Products below their reorder level',
            icon: TriangleAlert,
            tone: 'warning',
          },
          {
            category: 'overdue-purchase-orders',
            href: '/purchase-orders',
            label: 'Overdue POs',
            count: summary.data.alert_counts.overdue_purchase_orders,
            description: 'Purchase orders past their expected date',
            icon: CalendarClock,
            tone: 'warning',
            detail:
              overduePurchaseOrder && overdueDays
                ? `${overduePurchaseOrder.po_number} ${overdueDays} days overdue`
                : undefined,
          },
        ]
    : []
  const selectedNotificationAlert =
    selectedNotificationFilter === 'all'
        ? undefined
        : notificationAlerts.find(
            (alert) => alert.category === selectedNotificationFilter,
          )
  const visibleNotificationAlerts =
    selectedNotificationFilter === 'all'
        ? notificationAlerts
        : notificationAlerts.filter(
            (alert) =>
              alert.category === selectedNotificationFilter && alert.count > 0,
          )
  const notificationsLabel =
    summary.data && alertCount > 0
      ? `Notifications (${alertCount} active ${
          alertCount === 1 ? 'alert' : 'alerts'
        })`
      : 'Notifications'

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
    if (!isDesktop) return

    function handleSearchShortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        (!event.ctrlKey && !event.metaKey) ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== 'k'
      ) {
        return
      }

      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest('input, textarea, select, [contenteditable="true"]'))
      ) {
        return
      }

      const searchInput = globalSearchInputRef.current
      if (!searchInput) return

      event.preventDefault()
      searchInput.focus()
    }

    document.addEventListener('keydown', handleSearchShortcut)
    return () => document.removeEventListener('keydown', handleSearchShortcut)
  }, [isDesktop])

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
            ? REDUCED_MOTION_TRANSITION
            : LAYOUT_MOTION_TRANSITION
        }
        className="min-h-svh"
      >
        <header className="glass-bar sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-glass-border px-3 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                ref={menuButtonRef}
                aria-label="toggle sidebar"
                aria-expanded={isDesktop ? !desktopSidebarCollapsed : drawerOpen}
                className="inline-flex size-8 items-center justify-center rounded-md text-secondary transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                <span className="text-sm font-bold tracking-[0.06em]">SHARK</span>
              </div>
            </div>

            {navigationContext && (
              <nav
                aria-label="Breadcrumb"
                className="hidden min-w-0 shrink-0 items-center gap-1.5 text-xs text-muted md:flex"
              >
                <span>{navigationContext.groupLabel}</span>
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="truncate font-medium text-foreground">
                  {navigationContext.itemLabel}
                </span>
              </nav>
            )}

            <form
              role="search"
              aria-label="Global search"
              onSubmit={submitGlobalSearch}
              className="hidden min-w-0 flex-1 justify-center md:flex"
            >
              <label htmlFor="global-search" className="sr-only">
                Global search
              </label>
              <div className="relative w-full max-w-[30rem]">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                />
                <input
                  id="global-search"
                  ref={globalSearchInputRef}
                  type="search"
                  aria-label="Global search"
                  value={globalSearch}
                  onChange={(event) =>
                    setGlobalSearch(event.currentTarget.value)
                  }
                  placeholder="Search products or SKUs..."
                  className="h-9 w-full rounded-md border border-border-strong bg-surface/90 pl-9 pr-24 text-sm text-foreground outline-none transition-colors placeholder:text-muted hover:border-slate-400 focus-visible:border-accent focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-accent/15"
                />
                <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[0.625rem] text-muted">
                  Ctrl K / ⌘ K
                </kbd>
              </div>
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div className="hidden lg:block">
              <RoleBadge role={role} />
            </div>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={notificationsLabel}
                  className="relative inline-flex size-9 items-center justify-center rounded-md text-secondary transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Bell aria-hidden="true" className="size-4" />
                  {alertCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-out-of-stock px-1 text-[0.625rem] font-semibold leading-none tabular-nums text-white ring-2 ring-surface"
                    >
                      {alertCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                sideOffset={8}
                className="w-80 max-w-[calc(100vw-2rem)] overflow-hidden p-0"
              >
                <header className="flex items-start justify-between gap-3 border-b border-border px-3.5 py-2.5">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Inventory alerts
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      Current inventory exceptions
                    </p>
                  </div>
                  {summary.data &&
                    !summary.isLoading &&
                    !summary.isError &&
                    alertCount > 0 && (
                      <span className="shrink-0 rounded-md border border-out-of-stock-border bg-out-of-stock-bg px-2 py-0.5 text-xs font-semibold tabular-nums text-out-of-stock">
                        {alertCount} active
                      </span>
                    )}
                </header>
                <div className="p-3">
                  {summary.isLoading ? (
                    <p
                      role="status"
                      className="rounded-md border border-border bg-surface-subtle px-3 py-4 text-center text-sm text-muted"
                    >
                      Loading alerts...
                    </p>
                  ) : summary.isError ? (
                    <p
                      role="alert"
                      className="rounded-md border border-out-of-stock-border bg-out-of-stock-bg px-3 py-4 text-center text-sm font-medium text-out-of-stock"
                    >
                      Alerts unavailable.
                    </p>
                  ) : summary.data && alertCount === 0 ? (
                    <div
                      role="status"
                      className="rounded-md border border-border bg-surface-subtle px-3 py-5 text-center"
                    >
                      <CheckCircle2
                        aria-hidden="true"
                        className="mx-auto size-5 text-in-stock"
                      />
                      <p className="mt-2 text-sm font-semibold text-foreground">
                        You're all caught up
                      </p>
                      <p className="mt-1 text-xs leading-5 text-muted">
                        No inventory or purchase-order alerts right now.
                      </p>
                    </div>
                  ) : summary.data ? (
                    <div className="space-y-2.5">
                      {alertCount > 0 && (
                        <div
                          role="group"
                          aria-label="Filter inventory alerts"
                          className="flex flex-wrap gap-1.5"
                        >
                          {notificationFilters.map((filter) => (
                            <Button
                              key={filter.key}
                              type="button"
                              size="sm"
                              variant={
                                selectedNotificationFilter === filter.key
                                  ? 'outline'
                                  : 'ghost'
                              }
                              aria-pressed={
                                selectedNotificationFilter === filter.key
                              }
                              onClick={() =>
                                setSelectedNotificationFilter(filter.key)
                              }
                            >
                              {filter.label}
                            </Button>
                          ))}
                        </div>
                      )}
                      {selectedNotificationAlert?.count === 0 ? (
                        <p
                          role="status"
                          className="rounded-md border border-border bg-surface-subtle px-3 py-4 text-center text-sm text-muted"
                        >
                          {selectedNotificationAlert.category === 'out-of-stock'
                            ? 'No out-of-stock alerts right now.'
                            : selectedNotificationAlert.category === 'low-stock'
                              ? 'No low-stock alerts right now.'
                              : 'No overdue purchase orders right now.'}
                        </p>
                      ) : (
                        <nav
                          aria-label="Inventory alerts"
                          className="space-y-2"
                        >
                          {visibleNotificationAlerts.map((alert) => (
                            <NotificationAlertLink
                              key={alert.category}
                              href={alert.href}
                              label={alert.label}
                              count={alert.count}
                              description={alert.description}
                              icon={alert.icon}
                              tone={alert.tone}
                              detail={alert.detail}
                            />
                          ))}
                        </nav>
                      )}
                    </div>
                  ) : null}
                </div>
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Open top bar account menu"
                  className="inline-flex h-9 items-center gap-2 rounded-md px-2 text-secondary transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex size-6 items-center justify-center rounded-full border border-border bg-surface-subtle text-[0.625rem] font-semibold text-foreground"
                  >
                    {getUserInitials(user?.full_name, user?.username)}
                  </span>
                  <UserRound aria-hidden="true" className="size-4" />
                  <span className="hidden text-sm font-medium text-foreground sm:inline">
                    {user?.username}
                  </span>
                  <ChevronDown aria-hidden="true" className="size-3.5 text-muted" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={8} className="w-56 p-2">
                {user && (
                  <div className="mb-1 border-b border-border px-2 pb-2 pt-1">
                    <p className="text-sm font-semibold text-foreground">
                      {user.full_name || user.username}
                    </p>
                    <div className="mt-1.5">
                      <RoleBadge role={role} />
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  aria-label={loggingOut ? 'Logging out...' : 'Log out'}
                  aria-busy={loggingOut || undefined}
                  className="flex h-10 w-full items-center gap-2 rounded-md px-2 text-sm font-medium text-secondary outline-none hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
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
              className="absolute inset-0 bg-slate-950/30 backdrop-blur-[2px]"
              onClick={() => setDrawerOpen(false)}
            />
            <div
              ref={drawerRef}
              role="dialog"
              aria-label="Navigation"
              aria-modal="true"
              className="glass-popover absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto border-r border-glass-border p-4 shadow-lg"
            >
              <div className="mb-5 flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">
                    S
                  </div>
                  <div>
                    <span className="block text-sm font-bold leading-none tracking-[0.06em] text-foreground">
                      SHARK
                    </span>
                    <div className="mt-1">
                      <RoleBadge role={role} />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation"
                  className="inline-flex size-10 items-center justify-center rounded-md border border-border bg-surface text-secondary hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  onClick={() => setDrawerOpen(false)}
                >
                  <X aria-hidden="true" className="size-4" />
                  <span className="sr-only">Close</span>
                </button>
              </div>
              <NavigationLinks
                items={navigation}
                role={role}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
          </div>
        )}

        <main id="main-content" className="mx-auto max-w-[1600px] p-4 sm:p-5">
          <RouteTransition>
            <Outlet />
          </RouteTransition>
        </main>
      </motion.div>
    </div>
  )
}

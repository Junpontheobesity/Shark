import { type RefObject, useEffect, useRef } from 'react'
import { ChevronRight, X } from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { RoleBadge } from '@/components/shared/RoleBadge'
import type { AuthRole } from '@/features/auth/types'
import {
  getNavigationGroupForPath,
  getNavigationGroups,
  getNavigationItems,
  type NavigationItem,
} from './navigationConfig'
import { DESKTOP_SIDEBAR_WIDTHS } from './sidebarSizing'

interface SidebarProps {
  role: AuthRole | null
  collapsed: boolean
  drawerOpen: boolean
  onCloseDrawer: () => void
  menuButtonRef: RefObject<HTMLButtonElement | null>
}

function DrawerNavigationLinks({
  items,
  role,
  onNavigate,
}: {
  items: readonly NavigationItem[]
  role: AuthRole | null
  onNavigate: () => void
}) {
  const groups = getNavigationGroups(role)

  return (
    <nav aria-label="Primary" className="space-y-4">
      {groups.map((group) => {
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

export function Sidebar({
  role,
  collapsed,
  drawerOpen,
  onCloseDrawer,
  menuButtonRef,
}: SidebarProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const drawerRef = useRef<HTMLDivElement>(null)
  const activeGroup = getNavigationGroupForPath(pathname)
  const groups = getNavigationGroups(role)
  const items = getNavigationItems(role)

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
        onCloseDrawer()
        return
      }

      if (event.key !== 'Tab' || !drawer) return
      const tabbable = drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (tabbable.length === 0) return
      const first = tabbable[0]
      const last = tabbable[tabbable.length - 1]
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
  }, [drawerOpen, menuButtonRef, onCloseDrawer])

  return (
    <>
      <aside
        aria-label="Desktop navigation"
        style={{
          width: collapsed
            ? DESKTOP_SIDEBAR_WIDTHS.collapsed
            : DESKTOP_SIDEBAR_WIDTHS.expanded,
        }}
        className="fixed inset-y-0 left-0 z-30 hidden flex-col overflow-visible border-r border-border bg-surface transition-[width] duration-300 ease-in-out motion-reduce:transition-none lg:flex"
      >
        <div className="flex h-14 shrink-0 items-center justify-center border-b border-border px-3">
          <div className="flex min-w-0 items-center justify-center gap-2">
            <div
              className={`flex shrink-0 items-center justify-center rounded-md bg-primary font-bold text-white ${
                collapsed ? 'size-7 text-xs' : 'size-8 text-sm'
              }`}
            >
              S
            </div>
            {!collapsed && (
              <div className="min-w-0 overflow-hidden whitespace-nowrap">
                <p className="text-sm font-bold leading-none tracking-[0.06em] text-foreground">
                  SHARK
                </p>
                <p className="mt-1 text-[0.6875rem] leading-none text-muted">
                  Warehouse Ops
                </p>
              </div>
            )}
          </div>
        </div>

        {collapsed ? (
          <nav
            aria-label="Navigation groups"
            className="flex min-h-0 flex-1 flex-col gap-1 px-3 pt-4"
          >
            {groups.map((group) => {
              const Icon = group.icon
              const firstItem = items.find((item) => item.group === group.id)
              if (!firstItem) return null
              const active = activeGroup === group.id
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => navigate(firstItem.to)}
                  aria-label={group.label}
                  aria-pressed={active}
                  className="group relative flex h-12 w-full min-w-0 items-center justify-center rounded-md text-secondary outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-md border border-border bg-surface-hover"
                    />
                  )}
                  <Icon
                    aria-hidden="true"
                    className={`relative size-4.5 shrink-0 ${active ? 'text-accent' : 'text-secondary'}`}
                    strokeWidth={active ? 2.25 : 2}
                  />
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-[calc(100%+0.5rem)] top-1/2 z-50 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-md border border-border bg-primary px-2 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-[opacity,transform] duration-150 ease-in group-hover:translate-x-0 group-hover:opacity-100 group-hover:ease-out group-focus-visible:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:ease-out motion-reduce:transition-none"
                  >
                    {group.label}
                  </span>
                </button>
              )
            })}
          </nav>
        ) : (
          <nav
            aria-label="Primary"
            className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {groups.map((group, groupIndex) => {
              const groupItems = items.filter((item) => item.group === group.id)
              if (groupItems.length === 0) return null
              return (
                <div
                  key={group.id}
                  className={
                    groupIndex < groups.length - 1
                      ? 'mb-2 border-b border-border pb-2'
                      : ''
                  }
                >
                  <p className="mb-1 px-2 text-[0.625rem] font-semibold uppercase leading-[0.875rem] tracking-[0.08em] text-muted">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {groupItems.map((item) => {
                      const Icon = item.icon
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          className={({ isActive }) =>
                            `relative flex h-9 min-w-0 items-center gap-2 rounded-md px-2 text-[0.8125rem] font-medium leading-5 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring ${
                              isActive
                                ? 'font-semibold text-foreground'
                                : 'text-secondary hover:bg-surface-hover/70 hover:text-foreground'
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {isActive && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-md border border-border bg-surface-hover"
                                />
                              )}
                              <Icon
                                aria-hidden="true"
                                className={`relative size-4.5 shrink-0 ${
                                  isActive ? 'text-accent' : 'text-muted'
                                }`}
                                strokeWidth={isActive ? 2.25 : 2}
                              />
                              <span className="relative min-w-0 flex-1 truncate">
                                {item.label}
                              </span>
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
        )}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            aria-label="Close navigation overlay"
            aria-hidden="true"
            className="absolute inset-0 bg-primary/30 backdrop-blur-[2px]"
            onClick={onCloseDrawer}
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-label="Navigation"
            aria-modal="true"
            className="glass-popover absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto border-r border-glass-border p-4 shadow-lg"
          >
            <div className="mb-5 flex items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">
                  S
                </div>
                <div className="min-w-0">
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
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-secondary hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                onClick={onCloseDrawer}
              >
                <X aria-hidden="true" className="size-4" />
                <span className="sr-only">Close</span>
              </button>
            </div>
            <DrawerNavigationLinks
              items={items}
              role={role}
              onNavigate={onCloseDrawer}
            />
          </div>
        </div>
      )}
    </>
  )
}

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronRight, LogOut, UserRound } from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { RoleBadge } from '@/components/RoleBadge'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Spinner } from '@/components/ui/xevrion-loader-set'
import {
  ENTER_MOTION_TRANSITION,
  EXIT_MOTION_TRANSITION,
  LAYOUT_MOTION_TRANSITION,
  REDUCED_MOTION_TRANSITION,
} from '@/lib/animationTiming'
import type { AuthRole, AuthUser } from '@/features/auth/types'
import {
  getNavigationGroupForPath,
  getNavigationGroups,
  getNavigationItems,
} from './navigationConfig'
import { DESKTOP_SIDEBAR_WIDTHS } from './sidebarSizing'

const SIDEBAR_NAV_ICON_SIZE_CLASS = 'size-4.5'

interface DesktopSidebarProps {
  role: AuthRole | null
  user: AuthUser | null
  collapsed: boolean
  isLoggingOut: boolean
  onLogout: () => void
}

export function DesktopSidebar({
  role,
  user,
  collapsed,
  isLoggingOut,
  onLogout,
}: DesktopSidebarProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const activeGroup = getNavigationGroupForPath(pathname)
  const groups = getNavigationGroups(role)
  const items = getNavigationItems(role)
  const sidebarLayoutTransition = reduceMotion
    ? REDUCED_MOTION_TRANSITION
    : LAYOUT_MOTION_TRANSITION
  const sidebarEnterTransition = reduceMotion
    ? REDUCED_MOTION_TRANSITION
    : ENTER_MOTION_TRANSITION
  const sidebarExitTransition = reduceMotion
    ? REDUCED_MOTION_TRANSITION
    : EXIT_MOTION_TRANSITION

  return (
    <motion.aside
      aria-label="Desktop navigation"
      initial={false}
      animate={{
        width: collapsed
          ? DESKTOP_SIDEBAR_WIDTHS.collapsed
          : DESKTOP_SIDEBAR_WIDTHS.expanded,
      }}
      transition={sidebarLayoutTransition}
      className="fixed inset-y-0 left-0 z-30 hidden flex-col overflow-visible border-r border-border bg-surface md:flex"
    >
      <div className="flex h-14 shrink-0 items-center justify-center border-b border-border px-3">
        <div className="flex items-center justify-center gap-2">
          <div
            className={`flex shrink-0 items-center justify-center rounded-md bg-primary font-bold text-white ${
              collapsed ? 'size-7 text-xs' : 'size-8 text-sm'
            }`}
          >
            S
          </div>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={
                  reduceMotion
                    ? undefined
                    : {
                        opacity: 0,
                        x: -4,
                        transition: sidebarExitTransition,
                      }
                }
                transition={sidebarEnterTransition}
                className="overflow-hidden whitespace-nowrap"
              >
                <p className="text-sm font-bold leading-none tracking-[0.06em] text-foreground">
                  SHARK
                </p>
                <p className="mt-1 text-[0.6875rem] leading-none text-muted">
                  Warehouse Ops
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {collapsed ? (
        <nav aria-label="Navigation groups" className="flex min-h-0 flex-1 flex-col gap-1 px-3 pt-4">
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
                className="group relative flex h-13 w-full min-w-0 items-center justify-center rounded-md text-secondary outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md border border-border bg-surface-hover"
                  />
                )}
                <Icon
                  aria-hidden="true"
                  className={`relative ${SIDEBAR_NAV_ICON_SIZE_CLASS} shrink-0 ${active ? 'text-accent' : 'text-secondary'}`}
                  strokeWidth={active ? 2.25 : 2}
                />
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-[calc(100%+0.5rem)] top-1/2 z-50 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-md border border-border bg-primary px-2 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-[opacity,transform] duration-150 ease-in group-hover:ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:ease-out group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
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
                <p className="mb-1 px-2 text-[0.625rem] leading-[0.875rem] font-semibold uppercase tracking-[0.08em] text-muted">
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
                          `relative flex h-9 items-center gap-2 rounded-md px-2 text-[0.8125rem] leading-5 font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring ${
                            isActive
                              ? 'text-foreground font-semibold'
                              : 'text-secondary hover:bg-surface-hover/70 hover:text-foreground'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <motion.span
                                layoutId="desktop-sidebar-active-expanded"
                                aria-hidden="true"
                                className="absolute inset-0 rounded-md border border-border bg-surface-hover"
                                transition={sidebarLayoutTransition}
                              />
                            )}
                            <Icon
                              aria-hidden="true"
                              className={`relative ${SIDEBAR_NAV_ICON_SIZE_CLASS} shrink-0 ${
                                isActive ? 'text-accent' : 'text-muted'
                              }`}
                              strokeWidth={isActive ? 2.25 : 2}
                            />
                            <span className="relative min-w-0 flex-1 whitespace-nowrap">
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

      <div className="shrink-0 border-t border-border p-2">
        <Popover>
          <PopoverTrigger asChild>
            {collapsed ? (
              <button
                type="button"
                aria-label="Open account menu"
                className="group relative flex size-12 items-center justify-center rounded-md text-secondary outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserRound aria-hidden="true" className="size-5" />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Open account menu"
                className="flex h-12 w-full items-center gap-2 rounded-md px-2 text-left text-secondary outline-none transition-colors duration-150 hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle text-foreground">
                  <UserRound aria-hidden="true" className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.8125rem] leading-4 font-medium text-foreground">
                    {user?.full_name || user?.username || 'Account'}
                  </p>
                  <p className="mt-0.5 text-[0.6875rem] leading-4 capitalize text-muted">
                    {role}
                  </p>
                </div>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
              </button>
            )}
          </PopoverTrigger>
          <PopoverContent side="right" align="end" sideOffset={7} className="w-56 p-2">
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
              onClick={onLogout}
              disabled={isLoggingOut}
              aria-label={isLoggingOut ? 'Logging out...' : 'Log out'}
              aria-busy={isLoggingOut || undefined}
              className="flex h-10 w-full items-center gap-2 rounded-md px-2 text-sm font-medium text-secondary outline-none hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoggingOut ? (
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
    </motion.aside>
  )
}

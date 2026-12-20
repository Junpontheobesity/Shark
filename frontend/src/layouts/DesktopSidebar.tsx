import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronRight, LogOut, UserRound } from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Spinner } from '@/components/ui/xevrion-loader-set'
import type { AuthRole, AuthUser } from '@/types/auth'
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
  const sidebarTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.2, ease: [0.23, 1, 0.32, 1] as const }

  return (
    <motion.aside
      aria-label="Desktop navigation"
      initial={false}
      animate={{
        width: collapsed
          ? DESKTOP_SIDEBAR_WIDTHS.collapsed
          : DESKTOP_SIDEBAR_WIDTHS.expanded,
      }}
      transition={sidebarTransition}
      className="fixed inset-y-0 left-0 z-30 hidden flex-col overflow-visible border-r border-primary-hover bg-primary md:flex"
    >
      <div className="flex h-12 shrink-0 items-center justify-center border-b border-white/10 px-3">
        <div className="flex items-center justify-center gap-2">
          <div
            className={`flex shrink-0 items-center justify-center rounded-md bg-white font-bold text-primary ${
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
                exit={reduceMotion ? undefined : { opacity: 0, x: -4 }}
                transition={sidebarTransition}
                className="overflow-hidden whitespace-nowrap"
              >
                <p className="text-sm font-semibold leading-none text-white">SHARK</p>
                <p className="mt-1 text-[0.6875rem] leading-none text-slate-300">Inventory</p>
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
                className="group relative flex h-13 w-full min-w-0 items-center justify-center rounded-md text-slate-200 outline-none transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white"
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-white"
                  />
                )}
                <Icon
                  aria-hidden="true"
                  className={`relative ${SIDEBAR_NAV_ICON_SIZE_CLASS} shrink-0 ${active ? 'text-primary' : 'text-slate-200'}`}
                  strokeWidth={active ? 2.25 : 2}
                />
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-[calc(100%+0.5rem)] top-1/2 z-50 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-950 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-md transition duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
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
                    ? 'mb-2 border-b border-white/10 pb-2'
                    : ''
                }
              >
                <p className="mb-1 px-2 text-[0.625rem] leading-[0.875rem] font-semibold uppercase tracking-[0.08em] text-slate-300">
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
                          `relative flex h-9 items-center gap-2 rounded-md px-2 text-[0.8125rem] leading-5 font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-white ${
                            isActive
                              ? 'text-primary'
                              : 'text-slate-200 hover:bg-white/10 hover:text-white'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <motion.span
                                layoutId="desktop-sidebar-active-expanded"
                                aria-hidden="true"
                                className="absolute inset-0 rounded-md bg-white"
                                transition={sidebarTransition}
                              />
                            )}
                            <Icon
                              aria-hidden="true"
                              className={`relative ${SIDEBAR_NAV_ICON_SIZE_CLASS} shrink-0`}
                              strokeWidth={isActive ? 2.25 : 2}
                            />
                            <span className="relative min-w-0 flex-1 whitespace-nowrap">{item.label}</span>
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

      <div className="shrink-0 border-t border-white/10 p-2">
        <Popover>
          <PopoverTrigger asChild>
            {collapsed ? (
              <button
                type="button"
                aria-label="Open account menu"
                className="group relative flex size-12 items-center justify-center rounded-md text-slate-200 outline-none transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white"
              >
                <UserRound aria-hidden="true" className="size-5" />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Open account menu"
                className="flex h-12 w-full items-center gap-2 rounded-md px-2 text-left text-slate-200 outline-none transition-colors duration-150 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-slate-100">
                  <UserRound aria-hidden="true" className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.8125rem] leading-4 font-medium text-white">
                    {user?.full_name || user?.username || 'Account'}
                  </p>
                  <p className="mt-0.5 text-[0.6875rem] leading-4 capitalize text-slate-300">{role}</p>
                </div>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
              </button>
            )}
          </PopoverTrigger>
          <PopoverContent side="right" align="end" sideOffset={7} className="w-56 p-2">
            {user && (
              <div className="px-2 py-2">
                <p className="text-sm font-semibold text-foreground">
                  {user.full_name || user.username}
                </p>
                <p className="mt-0.5 text-xs capitalize text-secondary">{role}</p>
              </div>
            )}
            <button
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
              aria-label={isLoggingOut ? 'Logging out...' : 'Log out'}
              aria-busy={isLoggingOut || undefined}
              className="flex h-11 w-full items-center gap-2 rounded-md px-2 text-sm font-medium text-secondary outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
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

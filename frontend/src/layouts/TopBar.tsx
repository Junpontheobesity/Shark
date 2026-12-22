import {
  type FormEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  KeyRound,
  LogOut,
  PanelLeft,
  Search,
  UserRound,
} from 'lucide-react'
import { RoleBadge } from '@/components/shared/RoleBadge'
import { Spinner } from '@/components/shared/Spinner'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { AuthRole, AuthUser } from '@/features/auth/types'
import { getNavigationContext } from './navigationConfig'

interface TopBarProps {
  role: AuthRole | null
  user: AuthUser | null
  isDesktop: boolean
  sidebarExpanded: boolean
  isLoggingOut: boolean
  menuButtonRef: RefObject<HTMLButtonElement | null>
  onToggleSidebar: () => void
  onLogout: () => void
}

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

export function TopBar({
  role,
  user,
  isDesktop,
  sidebarExpanded,
  isLoggingOut,
  menuButtonRef,
  onToggleSidebar,
  onLogout,
}: TopBarProps) {
  const [globalSearch, setGlobalSearch] = useState('')
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const globalSearchInputRef = useRef<HTMLInputElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const navigationContext = getNavigationContext(location.pathname)

  function submitGlobalSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const search = globalSearch.trim()
    if (!search) return
    navigate(`/products?search=${encodeURIComponent(search)}`)
  }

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

  return (
    <header className="glass-bar sticky top-0 z-20 flex h-14 min-w-0 items-center gap-3 border-b border-glass-border px-3 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            ref={menuButtonRef}
            aria-label="Toggle sidebar"
            aria-expanded={sidebarExpanded}
            className="inline-flex size-8 items-center justify-center rounded-md text-secondary transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            onClick={onToggleSidebar}
          >
            <PanelLeft aria-hidden="true" className="size-4" />
          </button>
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">
              S
            </div>
            <span className="text-sm font-bold tracking-[0.06em] text-foreground">
              SHARK
            </span>
          </div>
        </div>

        {navigationContext && (
          <nav
            aria-label="Breadcrumb"
            className="hidden min-w-0 items-center gap-1.5 text-xs text-muted md:flex"
          >
            <span className="shrink-0">{navigationContext.groupLabel}</span>
            <span aria-hidden="true" className="shrink-0">
              /
            </span>
            <span
              aria-current="page"
              className="truncate font-medium text-foreground"
            >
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
          <div className="relative w-full max-w-xs lg:max-w-sm xl:max-w-md">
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
              className="h-9 w-full rounded-md border border-border-strong bg-surface/90 pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted hover:border-muted focus-visible:border-accent focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-accent/15 xl:pr-24"
            />
            <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[0.625rem] text-muted xl:inline">
              Ctrl K / ⌘ K
            </kbd>
          </div>
        </form>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden lg:block">
          <RoleBadge role={role} />
        </div>

        <Popover open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Open account menu"
              className="inline-flex h-9 items-center gap-2 rounded-md px-2 text-secondary transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span
                aria-hidden="true"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle text-[0.625rem] font-semibold text-foreground"
              >
                {getUserInitials(user?.full_name, user?.username)}
              </span>
              <UserRound aria-hidden="true" className="size-4 shrink-0" />
              <span className="hidden max-w-32 truncate text-sm font-medium text-foreground sm:inline">
                {user?.username}
              </span>
              <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" sideOffset={8} className="w-56 p-2">
            {user && (
              <div className="mb-1 border-b border-border px-2 pb-2 pt-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {user.full_name || user.username}
                </p>
                <div className="mt-1.5">
                  <RoleBadge role={role} />
                </div>
              </div>
            )}
            <Link
              to="/profile"
              onClick={() => setAccountMenuOpen(false)}
              className="flex h-10 w-full items-center gap-2 rounded-md px-2 text-sm font-medium text-secondary outline-none hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <KeyRound aria-hidden="true" className="size-4" />
              <span>Profile</span>
            </Link>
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
    </header>
  )
}

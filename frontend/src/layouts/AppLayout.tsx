import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { RouteTransition } from '@/components/shared/RouteTransition'
import { useAuth } from '@/features/auth/useAuth'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import {
  DESKTOP_MEDIA_QUERY,
  DESKTOP_SIDEBAR_COLLAPSED_KEY,
  DESKTOP_SIDEBAR_WIDTHS,
} from './sidebarSizing'

function readDesktopSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(DESKTOP_SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(
    readDesktopSidebarCollapsed,
  )
  const [isDesktop, setIsDesktop] = useState(() =>
    window.matchMedia(DESKTOP_MEDIA_QUERY).matches,
  )
  const navigate = useNavigate()
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { user, role, logout } = useAuth()

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
  }, [])

  function handleToggleSidebar() {
    if (isDesktop) {
      setDesktopSidebarCollapsed((collapsed) => !collapsed)
    } else {
      setDrawerOpen((open) => !open)
    }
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
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY)
    function updateDesktop(value: MediaQueryListEvent | MediaQueryList) {
      setIsDesktop(value.matches)
      if (value.matches) {
        setDrawerOpen(false)
      }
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

  return (
    <div className="min-h-svh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only fixed left-3 top-3 z-[70] rounded-md bg-primary px-4 py-3 text-sm font-medium text-white focus:not-sr-only"
      >
        Skip to main content
      </a>

      <Sidebar
        role={role}
        collapsed={desktopSidebarCollapsed}
        drawerOpen={drawerOpen}
        onCloseDrawer={closeDrawer}
        menuButtonRef={menuButtonRef}
      />

      <div
        data-testid="app-layout-content"
        style={{
          marginLeft: isDesktop
            ? desktopSidebarCollapsed
              ? DESKTOP_SIDEBAR_WIDTHS.collapsed
              : DESKTOP_SIDEBAR_WIDTHS.expanded
            : 0,
        }}
        className="min-h-svh min-w-0 overflow-x-clip transition-[margin-left] duration-300 ease-in-out motion-reduce:transition-none"
      >
        <TopBar
          role={role}
          user={user}
          isDesktop={isDesktop}
          sidebarExpanded={isDesktop ? !desktopSidebarCollapsed : drawerOpen}
          isLoggingOut={loggingOut}
          menuButtonRef={menuButtonRef}
          onToggleSidebar={handleToggleSidebar}
          onLogout={() => void handleLogout()}
        />

        <main
          id="main-content"
          className="mx-auto min-w-0 max-w-[1600px] p-4 sm:p-5"
        >
          <RouteTransition>
            <Outlet />
          </RouteTransition>
        </main>
      </div>
    </div>
  )
}

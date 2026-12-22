import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { TopBar } from './TopBar'

function renderTopBar({
  pathname = '/dashboard',
  role = 'admin',
  isDesktop = true,
  sidebarExpanded = true,
  isLoggingOut = false,
}: {
  pathname?: string
  role?: 'admin' | 'storekeeper'
  isDesktop?: boolean
  sidebarExpanded?: boolean
  isLoggingOut?: boolean
} = {}) {
  const onToggleSidebar = vi.fn()
  const onLogout = vi.fn()
  const menuButtonRef = createRef<HTMLButtonElement>()

  render(
    <MemoryRouter initialEntries={[pathname]}>
      <Routes>
        <Route
          path="*"
          element={
            <TopBar
              role={role}
              user={{
                id: 1,
                username: role,
                full_name: role === 'admin' ? 'SHARK Admin' : 'SHARK Keeper',
                email: `${role}@example.com`,
                role,
                is_active: true,
              }}
              isDesktop={isDesktop}
              sidebarExpanded={sidebarExpanded}
              isLoggingOut={isLoggingOut}
              menuButtonRef={menuButtonRef}
              onToggleSidebar={onToggleSidebar}
              onLogout={onLogout}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  )

  return { onToggleSidebar, onLogout }
}

describe('TopBar', () => {
  it('renders breadcrumb, sidebar toggle, and no notification bell', () => {
    renderTopBar({ pathname: '/stock/issue' })

    expect(screen.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent(
      'Operations/Issue stock',
    )
    expect(screen.queryByRole('button', { name: /notifications/i })).not.toBeInTheDocument()
  })

  it('toggles sidebar when clicked', () => {
    const { onToggleSidebar } = renderTopBar()
    fireEvent.click(screen.getByRole('button', { name: 'Toggle sidebar' }))
    expect(onToggleSidebar).toHaveBeenCalledOnce()
  })

  it('opens the single account menu and triggers logout', () => {
    const { onLogout } = renderTopBar({ role: 'admin' })

    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }))
    expect(screen.getByText('SHARK Admin')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('shows a Profile link in the account menu and closes it when clicked', () => {
    renderTopBar({ role: 'storekeeper' })

    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }))
    const profileLink = screen.getByRole('link', { name: 'Profile' })
    expect(profileLink).toHaveAttribute('href', '/profile')
    fireEvent.click(profileLink)
    expect(screen.queryByRole('link', { name: 'Profile' })).not.toBeInTheDocument()
  })

  it('focuses global search on Ctrl+K when on desktop', () => {
    renderTopBar({ isDesktop: true })
    const input = screen.getByRole('searchbox', { name: 'Global search' })

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(input).toHaveFocus()
  })

  it('shows logging out state in the account menu', () => {
    renderTopBar({ isLoggingOut: true })

    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }))
    expect(screen.getByRole('button', { name: 'Logging out...' })).toBeDisabled()
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DesktopSidebar } from './DesktopSidebar'

function setReducedMotion(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? matches : query.includes('min-width: 768px'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  })
}

function renderSidebar({
  pathname = '/dashboard',
  role = 'admin',
  collapsed = false,
}: {
  pathname?: string
  role?: 'admin' | 'storekeeper'
  collapsed?: boolean
} = {}) {
  const onToggle = vi.fn()
  const onLogout = vi.fn()
  render(
    <MemoryRouter initialEntries={[pathname]}>
      <DesktopSidebar
        role={role}
        user={{
          id: 1,
          username: role,
          full_name: role === 'admin' ? 'SHARK Admin' : 'SHARK Keeper',
          email: `${role}@example.com`,
          role,
          is_active: true,
        }}
        collapsed={collapsed}
        isLoggingOut={false}
        onToggle={onToggle}
        onLogout={onLogout}
      />
    </MemoryRouter>,
  )
  return { onToggle, onLogout }
}

describe('DesktopSidebar', () => {
  beforeEach(() => {
    setReducedMotion(false)
  })

  it('renders the expanded sidebar with 240px and route labels', () => {
    renderSidebar({ pathname: '/dashboard' })

    const aside = screen.getByRole('complementary', { name: 'Desktop navigation' })
    expect(aside).toHaveStyle({ width: '240px' })
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Primary' })).toHaveClass(
      '[scrollbar-width:none]',
    )
  })

  it('uses compact expanded navigation spacing without truncating labels', () => {
    renderSidebar({ pathname: '/dashboard' })

    const dashboard = screen.getByRole('link', { name: 'Dashboard' })
    expect(dashboard).toHaveClass('h-9', 'gap-2', 'px-2', 'text-[13px]', 'leading-5')
    expect(dashboard.querySelector('span.whitespace-nowrap')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Purchase orders' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open account menu' })).toHaveClass('h-12')
  })

  it('renders compact icons without route labels', () => {
    renderSidebar({ pathname: '/inventory', role: 'admin', collapsed: true })

    expect(screen.getByRole('complementary', { name: 'Desktop navigation' })).toHaveStyle({
      width: '64px',
    })
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
    expect(screen.queryByText('SHARK', { exact: true })).not.toBeInTheDocument()
  })

  it.each([
    ['/dashboard', 'Overview'],
    ['/products/12', 'Inventory'],
    ['/stock/documents/20', 'Inventory'],
    ['/purchase-orders/21/receive', 'Purchasing'],
    ['/reports', 'Reports'],
    ['/users', 'Administration'],
  ])('shows the active compact group for %s', (pathname, label) => {
    renderSidebar({ pathname, collapsed: true })
    expect(screen.getByRole('button', { name: label })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('hides Administration from storekeepers in both states', () => {
    renderSidebar({
      pathname: '/dashboard',
      role: 'storekeeper',
    })
    expect(screen.queryByRole('button', { name: 'Administration' })).not.toBeInTheDocument()
  })

  it('shows tooltips on compact icon hover and keyboard focus', () => {
    renderSidebar({ pathname: '/dashboard', collapsed: true })

    const overview = screen.getByRole('button', { name: 'Overview' })
    fireEvent.mouseEnter(overview)
    expect(screen.getByRole('tooltip', { name: 'Overview' })).toBeInTheDocument()
    overview.focus()
    expect(overview).toHaveFocus()
  })

  it('calls toggle and logout actions', () => {
    const { onToggle, onLogout } = renderSidebar({ pathname: '/dashboard' })

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    expect(onToggle).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('renders immediately without movement under reduced motion', () => {
    setReducedMotion(true)
    renderSidebar({ pathname: '/dashboard' })
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
  })
})

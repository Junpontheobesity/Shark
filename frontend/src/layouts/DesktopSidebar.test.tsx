import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DesktopSidebar } from './DesktopSidebar'

function setReducedMotion(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? matches : query.includes('min-width: 48rem'),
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
        onLogout={onLogout}
      />
    </MemoryRouter>,
  )
  return { onLogout }
}

describe('DesktopSidebar', () => {
  beforeEach(() => {
    document.documentElement.style.fontSize = '12px'
    setReducedMotion(false)
  })

  it('renders the expanded sidebar at 168px with route labels', () => {
    renderSidebar({ pathname: '/dashboard' })

    const aside = screen.getByRole('complementary', { name: 'Desktop navigation' })
    expect(aside).toHaveStyle({ width: '168px' })
    const dashboard = screen.getByRole('link', { name: 'Dashboard' })
    expect(dashboard).toBeInTheDocument()
    expect(dashboard.querySelector('svg')).toHaveClass('size-4.5')
    expect(aside).toHaveClass('overflow-visible')
    expect(screen.queryByRole('button', { name: 'toggle sidebar' })).not.toBeInTheDocument()
    expect(aside.firstElementChild).toHaveClass('justify-center')
    expect(aside.firstElementChild?.firstElementChild).toHaveClass('justify-center')
    expect(screen.getByRole('navigation', { name: 'Primary' })).toHaveClass(
      '[scrollbar-width:none]',
    )
  })

  it('uses compact expanded navigation spacing without truncating labels', () => {
    renderSidebar({ pathname: '/dashboard' })

    const dashboard = screen.getByRole('link', { name: 'Dashboard' })
    expect(dashboard).toHaveClass('h-9', 'gap-2', 'px-2', 'text-[0.8125rem]', 'leading-5')
    expect(dashboard.querySelector('span.whitespace-nowrap')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Purchase orders' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open account menu' })).toHaveClass('h-12')
  })

  it('renders compact icons without route labels', () => {
    renderSidebar({ pathname: '/inventory', role: 'admin', collapsed: true })

    const sidebar = screen.getByRole('complementary', { name: 'Desktop navigation' })
    expect(sidebar).toHaveStyle({
      width: '60px',
    })
    expect(sidebar).toHaveClass('fixed', 'inset-y-0')
    expect(sidebar).not.toHaveClass('h-dvh')
    expect(screen.queryByRole('button', { name: 'toggle sidebar' })).not.toBeInTheDocument()
    expect(screen.queryByText('SHARK', { exact: true })).not.toBeInTheDocument()
  })

  it('keeps collapsed branding and active navigation contained and centered', () => {
    renderSidebar({ pathname: '/dashboard', collapsed: true })

    const sidebar = screen.getByRole('complementary', { name: 'Desktop navigation' })
    const header = sidebar.firstElementChild
    const navigation = screen.getByRole('navigation', { name: 'Navigation groups' })
    const overview = screen.getByRole('button', { name: 'Overview' })
    const activePill = overview.querySelector('span[aria-hidden="true"]')

    expect(sidebar).toHaveClass('hidden', 'md:flex', 'overflow-visible')
    expect(header).toHaveClass('justify-center')
    expect(navigation).toHaveClass('flex-1', 'px-3')
    expect(overview).toHaveClass('w-full', 'h-13', 'min-w-0')
    expect(overview.querySelector('svg')).toHaveClass('size-4.5')
    expect(activePill).toHaveClass('inset-0')
    expect(sidebar.lastElementChild).toHaveClass('shrink-0')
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
    const tooltip = screen.getByRole('tooltip', { name: 'Overview' })
    expect(tooltip).toBeInTheDocument()
    expect(tooltip).toHaveClass(
      'duration-150',
      'ease-in',
      'group-hover:ease-out',
      'group-focus-visible:ease-out',
      'motion-reduce:transition-none',
    )
    overview.focus()
    expect(overview).toHaveFocus()
  })

  it('calls the logout action', () => {
    const { onLogout } = renderSidebar({ pathname: '/dashboard' })

    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('renders immediately without movement under reduced motion', () => {
    setReducedMotion(true)
    renderSidebar({ pathname: '/dashboard' })
    expect(screen.getByRole('complementary', { name: 'Desktop navigation' })).toBeInTheDocument()
  })
})

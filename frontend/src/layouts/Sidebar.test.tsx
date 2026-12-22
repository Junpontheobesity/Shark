import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Sidebar } from './Sidebar'

function setReducedMotion(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion')
        ? matches
        : query.includes('min-width: 64rem'),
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
  drawerOpen = false,
}: {
  pathname?: string
  role?: 'admin' | 'storekeeper'
  collapsed?: boolean
  drawerOpen?: boolean
} = {}) {
  const onCloseDrawer = vi.fn()
  const menuButtonRef = createRef<HTMLButtonElement>()
  const rendered = render(
    <MemoryRouter initialEntries={[pathname]}>
      <button type="button" ref={menuButtonRef} aria-label="Toggle sidebar" />
      <Sidebar
        role={role}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        onCloseDrawer={onCloseDrawer}
        menuButtonRef={menuButtonRef}
      />
    </MemoryRouter>,
  )
  return { onCloseDrawer, menuButtonRef, unmount: rendered.unmount }
}

describe('Sidebar', () => {
  beforeEach(() => {
    setReducedMotion(false)
  })

  it('renders the expanded desktop rail at 14rem above 1024px without an account menu', () => {
    renderSidebar({ pathname: '/dashboard' })

    const aside = screen.getByRole('complementary', { name: 'Desktop navigation' })
    expect(aside).toHaveStyle({ width: '224px' })
    expect(aside).toHaveClass('hidden', 'lg:flex', 'overflow-visible')
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Issue stock' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open account menu' })).not.toBeInTheDocument()
  })

  it('truncates long labels inside the expanded navigation', () => {
    renderSidebar({ pathname: '/dashboard' })

    const purchaseOrders = screen.getByRole('link', { name: 'Purchase orders' })
    expect(purchaseOrders.querySelector('span.truncate')).toBeInTheDocument()
  })

  it('renders the collapsed rail at 5rem with group icon buttons and tooltips', () => {
    renderSidebar({ pathname: '/dashboard', collapsed: true })

    const sidebar = screen.getByRole('complementary', { name: 'Desktop navigation' })
    expect(sidebar).toHaveStyle({ width: '80px' })
    expect(sidebar).toHaveClass('fixed', 'inset-y-0', 'overflow-visible')
    expect(screen.queryByText('SHARK', { exact: true })).not.toBeInTheDocument()

    const overview = screen.getByRole('button', { name: 'Overview' })
    fireEvent.mouseEnter(overview)
    expect(screen.getByRole('tooltip', { name: 'Overview' })).toBeInTheDocument()
  })

  it.each([
    ['/dashboard', 'Overview'],
    ['/products/12', 'Inventory'],
    ['/purchase-orders/21/receive', 'Operations'],
    ['/stock/issue', 'Operations'],
    ['/stock/documents/20', 'Operations'],
    ['/reports', 'Insights'],
    ['/users', 'Admin'],
  ])('highlights the active collapsed group for %s', (pathname, label) => {
    renderSidebar({ pathname, collapsed: true })
    expect(screen.getByRole('button', { name: label })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('hides Admin group from storekeepers in expanded and collapsed states', () => {
    const { unmount } = renderSidebar({ pathname: '/dashboard', role: 'storekeeper' })
    expect(screen.queryByText('Admin')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Adjust stock' })).not.toBeInTheDocument()
    unmount()

    renderSidebar({ pathname: '/dashboard', role: 'storekeeper', collapsed: true })
    expect(screen.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('renders the drawer below 1024px and closes on Escape or close button', () => {
    const { onCloseDrawer } = renderSidebar({ drawerOpen: true })

    const dialog = screen.getByRole('dialog', { name: 'Navigation' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog.parentElement).toHaveClass('lg:hidden')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onCloseDrawer).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Close navigation' }))
    expect(onCloseDrawer).toHaveBeenCalledTimes(2)
  })
})

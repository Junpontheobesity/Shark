import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthLayout } from './AuthLayout'

describe('AuthLayout', () => {
  it('renders child routes inside a main landmark', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AuthLayout />,
          children: [{ path: '/login', element: <h1>Login</h1> }],
        },
      ],
      { initialEntries: ['/login'] },
    )

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { name: 'Login' }),
    )
  })

  it('uses the subtle neutral grid canvas without heavy background media', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AuthLayout />,
          children: [{ path: '/login', element: <h1>Login</h1> }],
        },
      ],
      { initialEntries: ['/login'] },
    )

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('main')).toHaveClass('auth-canvas-grid')
    expect(document.querySelector('img[src="/bg_login.gif"]')).not.toBeInTheDocument()
  })

  it('renders the login card as a crisp frosted single card', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AuthLayout />,
          children: [{ path: '/login', element: <h1>Login</h1> }],
        },
      ],
      { initialEntries: ['/login'] },
    )

    render(<RouterProvider router={router} />)

    const card = screen.getByRole('heading', { name: 'Login' }).closest('section')
    expect(card).toHaveClass('glass-popover', 'border-glass-border', 'sm:max-w-md')
  })

  it('does not add a dark full-screen overlay', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AuthLayout />,
          children: [{ path: '/login', element: <h1>Login</h1> }],
        },
      ],
      { initialEntries: ['/login'] },
    )

    render(<RouterProvider router={router} />)

    expect(document.querySelector('.bg-slate-950\\/35')).not.toBeInTheDocument()
  })
})

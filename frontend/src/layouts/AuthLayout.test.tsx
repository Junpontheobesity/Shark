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

  it('renders the login background GIF as a decorative full-screen asset', () => {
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

    const background = document.querySelector('img[src="/bg_login.gif"]')
    expect(background).toHaveAttribute('alt', '')
    expect(background).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders the login card as a translucent glass surface', () => {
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
    expect(card).not.toHaveClass('bg-white/80')
    expect(card).toHaveStyle('background-color: rgba(0, 0, 0, 0.40)')
    expect(card).toHaveStyle('backdrop-filter: blur(5px)')
    expect(card).toHaveStyle('text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95)')
  })

  it('does not add a dark full-screen overlay over the GIF', () => {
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

import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthLayout } from './AuthLayout'

describe('AuthLayout', () => {
  it('renders child routes inside a full-viewport main landmark', () => {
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

    const main = screen.getByRole('main')
    expect(main).toContainElement(screen.getByRole('heading', { name: 'Login' }))
    expect(main).toHaveClass(
      'min-h-svh',
      'w-full',
      'bg-background',
      'lg:h-screen',
      'lg:overflow-hidden',
    )
  })

  it('does not render legacy background media or overlays', () => {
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

    expect(
      document.querySelector('img[src="/bg_login.gif"]'),
    ).not.toBeInTheDocument()
    expect(document.querySelector('.bg-slate-950\\/35')).not.toBeInTheDocument()
  })
})

/// <reference types="node" />

import { readFileSync } from 'node:fs'
import { fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { RouteTransition } from './RouteTransition'

function Harness() {
  const { pathname } = useLocation()

  return (
    <>
      <Link to="/dashboard">Dashboard</Link>
      <Link to="/dashboard?low_stock=true">Dashboard filtered</Link>
      <Link to="/products">Products</Link>
      <RouteTransition>
        <h1>{pathname}</h1>
      </RouteTransition>
    </>
  )
}

describe('RouteTransition', () => {
  it('uses 300ms ease-out route timing', () => {
    const indexCss = readFileSync(
      `${process.cwd()}/src/index.css`,
      'utf8',
    )
    expect(indexCss).toContain(
      'animation: route-enter var(--duration-page) var(--ease-enter) both;',
    )
  })

  it('keeps the wrapper for query-only changes', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Harness />
      </MemoryRouter>,
    )

    const wrapper = document.querySelector('.route-transition')
    expect(wrapper).not.toBeNull()

    fireEvent.click(screen.getByRole('link', { name: 'Dashboard filtered' }))

    expect(document.querySelector('.route-transition')).toBe(wrapper)
  })

  it('replaces the wrapper when the pathname changes', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Harness />
      </MemoryRouter>,
    )

    const wrapper = document.querySelector('.route-transition')
    fireEvent.click(screen.getByRole('link', { name: 'Products' }))

    expect(screen.getByRole('heading', { name: '/products' })).toBeInTheDocument()
    expect(document.querySelector('.route-transition')).not.toBe(wrapper)
  })
})

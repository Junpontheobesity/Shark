import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CleanMinimalSignIn } from './clean-minimal-sign-in'

describe('CleanMinimalSignIn', () => {
  it('renders the login heading and supplied form in a named section', () => {
    render(
      <CleanMinimalSignIn>
        <form aria-label="Sign-in form">
          <label htmlFor="username">Username</label>
          <input id="username" />
        </form>
      </CleanMinimalSignIn>,
    )

    expect(screen.getByRole('region', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Login', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Sign-in form' })).toBeInTheDocument()
    expect(screen.getByLabelText('Username')).toBeInTheDocument()
  })
})

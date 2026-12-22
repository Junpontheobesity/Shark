import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SkeletonLines } from './Skeleton'

describe('SkeletonLines', () => {
  it('renders an accessible loading status with requested line count', () => {
    const { container } = render(<SkeletonLines label="Loading rows" lines={3} />)
    expect(screen.getByRole('status', { name: 'Loading rows' })).toBeInTheDocument()
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(3)
  })
})

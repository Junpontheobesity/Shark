import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  buildCategoryColorMap,
  calculateCategoryShares,
  getInventoryValueTotal,
  getSegmentWidth,
  InventoryValueByCategoryChart,
} from './InventoryValueByCategoryChart'

const categories = [
  { category_id: 1, category_name: 'Phones', value: '1150.00' },
  { category_id: 2, category_name: 'Accessories', value: '200.00' },
]

describe('InventoryValueByCategoryChart helpers', () => {
  it('uses largest remainder so one-decimal shares sum to 100.0', () => {
    const shares = calculateCategoryShares([
      { category_id: 1, category_name: 'A', value: '1.00' },
      { category_id: 2, category_name: 'B', value: '1.00' },
      { category_id: 3, category_name: 'C', value: '1.00' },
    ])

    expect(shares.map((share) => share.percentage)).toEqual([
      33.4,
      33.3,
      33.3,
    ])
    expect(
      shares.reduce(
        (total, share) => total + Math.round(share.percentage * 10),
        0,
      ),
    ).toBe(1000)
  })

  it('formats zero totals and tiny positive shares safely', () => {
    expect(getInventoryValueTotal([])).toBe(0)
    expect(getInventoryValueTotal(categories)).toBe(1350)
    expect(getSegmentWidth(0)).toBe('0%')
    expect(getSegmentWidth(2.4)).toBe('4px')
    expect(getSegmentWidth(12.5)).toBe('12.5%')
  })

  it('keeps category colors stable when category order changes', () => {
    const original = buildCategoryColorMap(categories)
    const reversed = buildCategoryColorMap([...categories].reverse())

    expect(reversed.get('Phones')).toBe(original.get('Phones'))
    expect(reversed.get('Accessories')).toBe(original.get('Accessories'))
    expect(new Set(original.values()).size).toBe(2)
  })

  it('renders total value and category rows', () => {
    render(<InventoryValueByCategoryChart categories={categories} />)

    expect(screen.getByText('$1350.00')).toBeInTheDocument()
    expect(screen.getByText('Phones')).toBeInTheDocument()
    expect(screen.getByText('$1150.00')).toBeInTheDocument()
    expect(screen.getByText('85.2%')).toBeInTheDocument()
  })

  it('renders one full-width segmented bar and visible tiny slivers', () => {
    render(
      <InventoryValueByCategoryChart
        categories={[
          { category_id: 1, category_name: 'Phones', value: '99.00' },
          { category_id: 2, category_name: 'Accessories', value: '1.00' },
        ]}
      />,
    )

    expect(
      screen.getByRole('img', {
        name: 'Inventory value by category distribution',
      }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('inventory-value-segments')).toHaveClass(
      'w-full',
    )
    expect(screen.getByTestId('category-segment-2')).toHaveStyle({
      width: '4px',
    })
  })

  it('renders no chart rows when total inventory value is zero', () => {
    render(
      <InventoryValueByCategoryChart
        categories={[
          { category_id: 1, category_name: 'Phones', value: '0.00' },
        ]}
      />,
    )

    expect(screen.queryByText('Phones')).not.toBeInTheDocument()
  })
})

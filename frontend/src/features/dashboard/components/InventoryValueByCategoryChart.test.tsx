import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InventoryValueByCategoryChart } from './InventoryValueByCategoryChart'
import {
  buildCategoryColorMap,
  calculateCategoryShares,
  getCategoryChartRows,
  getInventoryValueTotal,
} from './inventoryValueChartUtils'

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

  it('formats zero totals safely', () => {
    expect(getInventoryValueTotal([])).toBe(0)
    expect(getInventoryValueTotal(categories)).toBe(1350)
  })

  it('sorts category chart rows by value with a stable tie break', () => {
    expect(
      getCategoryChartRows([
        { category_id: 1, category_name: 'Phones', value: '100.00' },
        { category_id: 2, category_name: 'Accessories', value: '200.00' },
        { category_id: 3, category_name: 'Audio', value: '200.00' },
      ]).map((category) => category.category_name),
    ).toEqual(['Accessories', 'Audio', 'Phones'])
  })

  it('keeps category colors stable when category order changes', () => {
    const original = buildCategoryColorMap(categories)
    const reversed = buildCategoryColorMap([...categories].reverse())

    expect(reversed.get('Phones')).toBe(original.get('Phones'))
    expect(reversed.get('Accessories')).toBe(original.get('Accessories'))
    expect(new Set(original.values()).size).toBe(2)
  })

  it('renders category bars in descending value order with exact values', () => {
    render(
      <InventoryValueByCategoryChart
        categories={[...categories].reverse()}
      />,
    )

    expect(
      screen.getByRole('img', {
        name: 'Inventory value by category',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('$1350.00')).toBeInTheDocument()
    expect(screen.queryByTestId('category-segment-2')).not.toBeInTheDocument()

    const categoryList = screen.getByRole('list', {
      name: 'Inventory value by category list',
    })
    const rows = within(categoryList).getAllByRole('listitem')

    expect(rows[0]).toHaveTextContent('Phones')
    expect(rows[0]).toHaveTextContent('$1150.00')
    expect(rows[1]).toHaveTextContent('Accessories')
    expect(rows[1]).toHaveTextContent('$200.00')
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

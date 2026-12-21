import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { DashboardLowStockProduct } from '../types'
import {
  getLowStockChartRows,
  LowStockGapChart,
} from './LowStockGapChart'

function createLowStockRow(index: number): DashboardLowStockProduct {
  return {
    product_id: index,
    sku: `SKU-${String(index).padStart(3, '0')}`,
    name: `Product ${index}`,
    quantity_on_hand: index === 1 ? 0 : index,
    reorder_level: 5,
    shortfall: index === 1 ? 5 : 1,
    on_order: 0,
  }
}

describe('LowStockGapChart', () => {
  it('limits the reorder comparison to the first six API rows', () => {
    const rows = Array.from({ length: 7 }, (_, index) =>
      createLowStockRow(index + 1),
    )

    expect(getLowStockChartRows(rows)).toEqual(rows.slice(0, 6))
    expect(getLowStockChartRows(rows)[0]).toMatchObject({
      quantity_on_hand: 0,
      reorder_level: 5,
      shortfall: 5,
    })
  })

  it('shows labeled on-hand and reorder comparisons with exact values', () => {
    render(<LowStockGapChart rows={[createLowStockRow(1)]} />)

    expect(
      screen.getByRole('img', {
        name: 'On-hand quantity and reorder level for products needing reorder',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('On-hand quantity')).toBeInTheDocument()
    expect(screen.getByText('Reorder level')).toBeInTheDocument()
    expect(screen.getByText('0 on hand / 5 reorder level')).toBeInTheDocument()
    expect(screen.getByText('Shortfall: 5')).toBeInTheDocument()
  })
})

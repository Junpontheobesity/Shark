import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  formatBucketLabel,
  formatCompactNumber,
  getMovementTooltipRows,
  getXAxisInterval,
  getYAxisWidth,
  stockMovementChartConfig,
  StockMovementChart,
} from './StockMovementChart'

describe('StockMovementChart', () => {
  it('uses green received and amber issued series with matching labels', () => {
    expect(stockMovementChartConfig.units_in).toEqual({
      label: 'Units received',
      color: '#15803d',
    })
    expect(stockMovementChartConfig.units_out).toEqual({
      label: 'Units issued',
      color: '#b45309',
    })
  })

  it('formats tooltip rows with date, received units, and issued units', () => {
    expect(
      getMovementTooltipRows({
        date: '2026-12-01',
        units_in: 12,
        units_out: 5,
      }),
    ).toEqual({
      date: 'Dec 1',
      received: 12,
      issued: 5,
    })
  })

  it('formats compact axis values and expands width for larger values', () => {
    expect(formatCompactNumber(1200)).toBe('1.2k')
    expect(getYAxisWidth(1200)).toBeGreaterThanOrEqual(40)
    expect(getYAxisWidth(1200000000000000)).toBeGreaterThan(
      getYAxisWidth(1200),
    )
  })

  it('uses readable tick intervals and consistent date labels', () => {
    expect(getXAxisInterval(7)).toBe(0)
    expect(getXAxisInterval(30)).toBe(4)
    expect(getXAxisInterval(90)).toBe(1)
    expect(formatBucketLabel('2026-12-01')).toBe('Dec 1')
  })

  it('keeps an accessible chart label and legend', () => {
    render(
      <StockMovementChart
        movement={{
          period_days: 30,
          bucket: 'day',
          buckets: [
            { date: '2026-12-01', units_in: 12, units_out: 5 },
          ],
        }}
      />,
    )

    expect(
      screen.getByRole('img', {
        name: /stock movement for the last 30 days/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Units received')).toBeInTheDocument()
    expect(screen.getByText('Units issued')).toBeInTheDocument()
  })
})

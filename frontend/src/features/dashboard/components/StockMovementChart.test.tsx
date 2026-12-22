import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StockMovementChart } from './StockMovementChart'
import {
  formatBucketLabel,
  formatCompactNumber,
  getMovementTooltipRows,
  getXAxisInterval,
  getYAxisWidth,
  stockMovementChartConfig,
} from './stockMovementChartUtils'

describe('StockMovementChart', () => {
  it('retains the received and issued series labels and colors', () => {
    expect(stockMovementChartConfig.units_in).toEqual({
      label: 'Units received',
      color: 'var(--color-in-stock)',
    })
    expect(stockMovementChartConfig.units_out).toEqual({
      label: 'Units issued',
      color: 'var(--color-primary)',
    })
  })

  it('formats daily and weekly bucket labels', () => {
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

    expect(
      getMovementTooltipRows({
        week_start: '2026-11-30',
        units_in: 21,
        units_out: 8,
      }),
    ).toEqual({
      date: 'Nov 30',
      received: 21,
      issued: 8,
    })
  })

  it('renders received, issued, and net totals from chart buckets', () => {
    render(
      <StockMovementChart
        movement={{
          period_days: 30,
          bucket: 'day',
          buckets: [
            { date: '2026-12-01', units_in: 12, units_out: 5 },
            { date: '2026-12-02', units_in: 3, units_out: 0 },
          ],
        }}
      />,
    )

    const totals = screen.getByLabelText('Stock movement period totals')
    expect(within(totals).getByText('15')).toBeInTheDocument()
    expect(within(totals).getByText('5')).toBeInTheDocument()
    expect(within(totals).getByText('+10')).toBeInTheDocument()
  })

  it('renders zero totals for a period with no movement', () => {
    render(
      <StockMovementChart
        movement={{
          period_days: 7,
          bucket: 'day',
          buckets: [
            { date: '2026-12-01', units_in: 0, units_out: 0 },
          ],
        }}
      />,
    )

    const totals = screen.getByLabelText('Stock movement period totals')
    expect(within(totals).getByText('Received')).toBeInTheDocument()
    expect(within(totals).getByText('Issued')).toBeInTheDocument()
    expect(within(totals).getByText('Net')).toBeInTheDocument()
    expect(within(totals).getAllByText('0')).toHaveLength(3)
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

  it('renders received and issued as labeled time-series lines', () => {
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
        name: /stock movement trend for the last 30 days/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Units received')).toBeInTheDocument()
    expect(screen.getByText('Units issued')).toBeInTheDocument()
  })

  it('places the legend beside the period totals', () => {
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

    const totals = screen.getByLabelText('Stock movement period totals')
    const legend = screen.getByLabelText('Stock movement chart legend')
    expect(totals.nextElementSibling).toBe(legend)
  })

  it('uses a taller desktop chart and shorter responsive heights', () => {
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
        name: /stock movement trend for the last 30 days/i,
      }),
    ).toHaveClass(
      'h-64',
      'min-h-64',
      'md:h-72',
      'md:min-h-72',
      'xl:h-80',
      'xl:min-h-80',
    )
  })
})

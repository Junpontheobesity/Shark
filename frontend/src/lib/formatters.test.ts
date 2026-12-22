import { describe, expect, it } from 'vitest'
import {
  formatCurrency,
  formatDelta,
  formatReasonCode,
  getDaysOverdue,
} from './formatters'

describe('getDaysOverdue', () => {
  it('compares date-only values without a timezone shift', () => {
    expect(getDaysOverdue('2026-01-04', '2026-01-10')).toBe(6)
  })

  it('returns null on the same day and the next day', () => {
    expect(getDaysOverdue('2026-01-10', '2026-01-10')).toBeNull()
    expect(getDaysOverdue('2026-01-11', '2026-01-10')).toBeNull()
  })
})

describe('formatReasonCode', () => {
  it('maps known reason codes to readable labels', () => {
    expect(formatReasonCode('DAMAGED_LOST')).toBe('Damaged / Lost')
    expect(formatReasonCode('RETURN_TO_SUPPLIER')).toBe(
      'Return to supplier',
    )
  })

  it('uses safe fallbacks for null and unknown reasons', () => {
    expect(formatReasonCode(null)).toBe('—')
    expect(formatReasonCode('UNKNOWN')).toBe('Unknown reason')
  })
})

describe('formatDelta', () => {
  it('prefixes positive numbers with a plus sign', () => {
    expect(formatDelta(5)).toBe('+5')
    expect(formatDelta(0)).toBe('0')
    expect(formatDelta(-3)).toBe('-3')
  })
})

describe('formatCurrency', () => {
  it('formats numeric strings with two decimal places', () => {
    expect(formatCurrency('1000')).toBe('$1,000.00')
    expect(formatCurrency('12.5')).toBe('$12.50')
    expect(formatCurrency('not-a-number')).toBe('$not-a-number')
  })
})

export function formatMoney(value: string): string {
  return `$${value}`
}

export function formatCurrency(value: string): string {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return `$${value}`

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatWholeDollar(value: string): string {
  const amount = Number(value)
  if (!Number.isFinite(amount)) {
    return `$${value}`
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDelta(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}

function parseDateOnly(value: string): number | null {
  const parts = value.split('-')
  if (parts.length !== 3) return null

  const [year, month, day] = parts.map(Number)
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return null
  }

  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }

  return date.getTime()
}

function formatDateOnly(value: Date): string {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getDaysOverdue(
  expectedDate: string | null,
  todayDate = formatDateOnly(new Date()),
): number | null {
  if (!expectedDate) return null

  const expected = parseDateOnly(expectedDate)
  const today = parseDateOnly(todayDate)
  if (expected === null || today === null) return null

  const days = Math.floor((today - expected) / 86_400_000)
  return days > 0 ? days : null
}

const reasonLabels: Record<string, string> = {
  SALE: 'Sale',
  DAMAGED_LOST: 'Damaged / Lost',
  RETURN_TO_SUPPLIER: 'Return to supplier',
  INTERNAL_USE: 'Internal use',
}

export function formatReasonCode(value: string | null): string {
  if (!value) return '—'
  return reasonLabels[value] ?? 'Unknown reason'
}

export function formatDate(value: string | null): string {
  if (!value) {
    return 'Not set'
  }

  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
}

export function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
}

export const formatDashboardDate = formatDate
export const formatDashboardDateTime = formatDateTime

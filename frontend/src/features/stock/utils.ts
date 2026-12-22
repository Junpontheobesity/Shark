import type { Product } from '@/features/products/types'
import type { IssueInput, IssueLineInput } from './types'

const ISSUE_REASON_LABELS: Record<IssueInput['reason_code'], string> = {
  SALE: 'Sale',
  DAMAGED_LOST: 'Damaged or lost',
  RETURN_TO_SUPPLIER: 'Return to supplier',
  INTERNAL_USE: 'Internal use',
}

export function formatIssueConfirmDescription(
  reasonCode: IssueInput['reason_code'],
  lines: IssueLineInput[],
): string {
  let totalUnits = 0
  let totalSerials = 0
  for (const line of lines) {
    totalUnits += line.quantity
    totalSerials += line.serials?.length ?? 0
  }

  const lineLabel = lines.length === 1 ? '1 line' : `${lines.length} lines`
  const unitLabel = totalUnits === 1 ? '1 unit' : `${totalUnits} units`
  const serialPart =
    totalSerials > 0
      ? `, ${totalSerials === 1 ? '1 serial number' : `${totalSerials} serial numbers`}`
      : ''

  return `Issue ${lineLabel} (${unitLabel}${serialPart}) for ${ISSUE_REASON_LABELS[reasonCode]}? Stock levels will be reduced and a permanent ledger entry will be posted.`
}

export interface AdjustConfirmLine {
  product: Product
  counted_quantity: number
  serials?: string[]
}

export function formatAdjustConfirmDescription(
  lines: AdjustConfirmLine[],
): string {
  let added = 0
  let removed = 0
  let totalSerials = 0

  for (const line of lines) {
    const delta = line.counted_quantity - line.product.quantity_on_hand
    if (delta > 0) added += delta
    else if (delta < 0) removed += Math.abs(delta)
    totalSerials += line.serials?.length ?? 0
  }

  const lineLabel = lines.length === 1 ? '1 line' : `${lines.length} lines`
  const deltaParts: string[] = []
  if (added > 0) deltaParts.push(`+${added}`)
  if (removed > 0) deltaParts.push(`-${removed}`)
  const deltaLabel = deltaParts.join(' / ')
  const serialPart =
    totalSerials > 0
      ? `, ${totalSerials === 1 ? '1 serial number' : `${totalSerials} serial numbers`}`
      : ''

  return `Post adjustment for ${lineLabel} (${deltaLabel}${serialPart})? Past ledger entries cannot be reversed.`
}

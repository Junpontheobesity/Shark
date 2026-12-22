import type { FieldErrors, UseFormGetFieldState } from 'react-hook-form'
import type { ReceiptLineInput } from '@/features/stock/types'
import type { PurchaseOrderFormValues } from './schemas'
import type { PurchaseOrderLine } from './types'

export function outstandingQuantity(line: PurchaseOrderLine): number {
  return Math.max(0, line.quantity_ordered - line.quantity_received)
}

export function summarizeReceiptLines(lines: ReceiptLineInput[]): {
  lineCount: number
  totalUnits: number
  totalSerials: number
} {
  let totalUnits = 0
  let totalSerials = 0

  for (const line of lines) {
    totalUnits += line.quantity
    totalSerials += line.serials?.length ?? 0
  }

  return {
    lineCount: lines.length,
    totalUnits,
    totalSerials,
  }
}

export function formatReceiptConfirmDescription(
  lines: ReceiptLineInput[],
): string {
  const { lineCount, totalUnits, totalSerials } = summarizeReceiptLines(lines)
  const lineLabel = lineCount === 1 ? '1 line' : `${lineCount} lines`
  const unitLabel = totalUnits === 1 ? '1 unit' : `${totalUnits} units`
  const serialPart =
    totalSerials > 0
      ? `, ${totalSerials === 1 ? '1 serial number' : `${totalSerials} serial numbers`}`
      : ''

  return `Post receipt for ${lineLabel} (${unitLabel}${serialPart})? Stock levels and the purchase order will be updated immediately.`
}

export interface PurchaseOrderErrorSummaryItem {
  id: string
  label: string
  message: string
}

export type LineFieldErrorMap = Record<
  number,
  Partial<Record<'product' | 'quantity' | 'unitCost', string>>
>

export function collectPurchaseOrderErrors(
  errors: FieldErrors<PurchaseOrderFormValues>,
  getFieldState: UseFormGetFieldState<PurchaseOrderFormValues>,
  lineCount: number,
): {
  lineFieldErrors: LineFieldErrorMap
  errorSummaryItems: PurchaseOrderErrorSummaryItem[]
} {
  const lineFieldErrors: LineFieldErrorMap = {}
  const errorSummaryItems: PurchaseOrderErrorSummaryItem[] = []

  const supplierError = errors.supplier?.message
  if (supplierError) {
    errorSummaryItems.push({
      id: 'supplier',
      label: 'Supplier',
      message: supplierError,
    })
  }

  const expectedDateError = errors.expected_date?.message
  if (expectedDateError) {
    errorSummaryItems.push({
      id: 'expected-date',
      label: 'Expected date',
      message: expectedDateError,
    })
  }

  const linesError = errors.lines?.message
  if (linesError) {
    errorSummaryItems.push({
      id: 'line-items-heading',
      label: 'Line items',
      message: linesError,
    })
  }

  for (let index = 0; index < lineCount; index += 1) {
    const rowErrors: Partial<Record<'product' | 'quantity' | 'unitCost', string>> = {}
    const productError = getFieldState(`lines.${index}.product`).error?.message
    const quantityError = getFieldState(`lines.${index}.quantity`).error?.message
    const unitCostError = getFieldState(`lines.${index}.unitCost`).error?.message

    if (productError) {
      rowErrors.product = productError
      errorSummaryItems.push({
        id: `line-item-${index + 1}-product`,
        label: `Line ${index + 1} product`,
        message: productError,
      })
    }
    if (quantityError) {
      rowErrors.quantity = quantityError
      errorSummaryItems.push({
        id: `line-item-${index + 1}-quantity`,
        label: `Line ${index + 1} quantity`,
        message: quantityError,
      })
    }
    if (unitCostError) {
      rowErrors.unitCost = unitCostError
      errorSummaryItems.push({
        id: `line-item-${index + 1}-unit-cost`,
        label: `Line ${index + 1} unit cost`,
        message: unitCostError,
      })
    }
    if (Object.keys(rowErrors).length > 0) lineFieldErrors[index] = rowErrors
  }

  return { lineFieldErrors, errorSummaryItems }
}

import type { UseFormRegisterReturn } from 'react-hook-form'
import { SerialInput } from '@/components/shared/SerialInput'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { ProductDetail } from '@/features/products/types'
import { cn } from '@/lib/utils'
import type { PurchaseOrderLine } from '../types'
import { outstandingQuantity } from '../utils'

interface ReceiveLineCardProps {
  line: PurchaseOrderLine
  index: number
  product: ProductDetail | undefined
  rawQuantity: string
  serials: string[]
  quantityError?: string
  serialsError?: string
  disabled: boolean
  quantityRegistration: UseFormRegisterReturn
  onFillRemaining: () => void
  onSerialsChange: (serials: string[]) => void
}

export function ReceiveLineCard({
  line,
  index,
  product,
  rawQuantity,
  serials,
  quantityError,
  serialsError,
  disabled,
  quantityRegistration,
  onFillRemaining,
  onSerialsChange,
}: ReceiveLineCardProps) {
  const remaining = outstandingQuantity(line)
  const parsedQuantity = rawQuantity === '' ? 0 : Number(rawQuantity)
  const isOverReceiving =
    Number.isFinite(parsedQuantity) && parsedQuantity > remaining
  const afterReceipt = Math.min(
    line.quantity_ordered,
    line.quantity_received + Math.max(0, parsedQuantity),
  )
  const progressPct =
    line.quantity_ordered > 0
      ? Math.min(100, (afterReceipt / line.quantity_ordered) * 100)
      : 0

  return (
    <div
      className={cn(
        'rounded-lg border p-3 transition-colors',
        isOverReceiving
          ? 'border-out-of-stock-border bg-out-of-stock-bg/40'
          : 'border-border bg-surface',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-foreground">
            {product?.name ?? `Product ${line.product}`}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            {product?.sku && <span className="font-mono">{product.sku}</span>}
            {product?.tracks_serial === 1 && <Badge variant="info">Serial</Badge>}
          </div>
        </div>
        <Badge variant="po-partial" className="tabular-nums">
          Remaining: {remaining}
        </Badge>
      </div>

      <div className="mt-2.5 space-y-1">
        <div className="flex items-center justify-between text-xs tabular-nums text-secondary">
          <span>
            Received {line.quantity_received} / {line.quantity_ordered}
          </span>
          {parsedQuantity > 0 && !isOverReceiving && (
            <span className="font-medium text-in-stock">
              After receipt: {afterReceipt} / {line.quantity_ordered}
            </span>
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-hover">
          <div
            className={cn(
              'h-full rounded-full transition-all',
              isOverReceiving
                ? 'bg-out-of-stock'
                : afterReceipt === line.quantity_ordered
                  ? 'bg-in-stock'
                  : 'bg-po-partial',
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div className="min-w-28 flex-1">
          <label
            htmlFor={`received-quantity-${line.id}`}
            className="mb-1 block text-xs font-medium text-secondary"
          >
            Receive qty (max {remaining})
          </label>
          <input
            type="number"
            min={0}
            max={remaining}
            step={1}
            inputMode="numeric"
            id={`received-quantity-${line.id}`}
            aria-label={`Received quantity for ${product?.name ?? `Product ${line.product}`}, line ${index + 1}`}
            aria-invalid={Boolean(quantityError) || isOverReceiving}
            aria-describedby={
              quantityError ? `received-quantity-${line.id}-error` : undefined
            }
            disabled={disabled}
            className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15"
            {...quantityRegistration}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={onFillRemaining}
        >
          All ({remaining})
        </Button>
      </div>

      {isOverReceiving && !quantityError && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-out-of-stock">
          Cannot exceed outstanding quantity of {remaining}.
        </p>
      )}
      {quantityError && (
        <p
          id={`received-quantity-${line.id}-error`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-out-of-stock"
        >
          {quantityError}
        </p>
      )}

      {product?.tracks_serial === 1 && parsedQuantity > 0 && (
        <div className="mt-3">
          <SerialInput
            id={`received-serials-${line.id}`}
            label={`Serial numbers for ${product.name}`}
            value={serials}
            quantity={parsedQuantity}
            onChange={onSerialsChange}
            error={serialsError}
            disabled={disabled}
          />
        </div>
      )}
    </div>
  )
}

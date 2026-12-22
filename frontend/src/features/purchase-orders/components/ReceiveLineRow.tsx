import type { UseFormRegisterReturn } from 'react-hook-form'
import { SerialInput } from '@/components/shared/SerialInput'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { ProductDetail } from '@/features/products/types'
import { cn } from '@/lib/utils'
import type { PurchaseOrderLine } from '../types'
import { outstandingQuantity } from '../utils'

interface ReceiveLineRowProps {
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

export function ReceiveLineRow({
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
}: ReceiveLineRowProps) {
  const remaining = outstandingQuantity(line)
  const receivedQuantity = rawQuantity === '' ? 0 : Number(rawQuantity)
  const isOverReceiving =
    Number.isFinite(receivedQuantity) && receivedQuantity > remaining
  const afterReceipt = Math.min(
    line.quantity_ordered,
    line.quantity_received + Math.max(0, receivedQuantity),
  )

  return (
    <tr
      className={cn(
        'block border-b border-border p-4 last:border-0 md:table-row md:p-0',
        isOverReceiving && 'bg-out-of-stock-bg/30',
      )}
    >
      <td className="block px-0 py-1 font-medium text-foreground md:table-cell md:px-4 md:py-3">
        <span className="mr-2 text-xs uppercase text-muted md:hidden">
          Product
        </span>
        <div className="inline-flex flex-wrap items-center gap-1.5">
          <span>{product?.name ?? `Product ${line.product}`}</span>
          {product?.tracks_serial === 1 && <Badge variant="info">Serial</Badge>}
        </div>
        {product?.sku && (
          <span className="mt-0.5 block font-mono text-xs text-muted">
            {product.sku}
          </span>
        )}
      </td>
      <td className="block px-0 py-1 tabular-nums text-secondary md:table-cell md:px-4 md:py-3 md:text-right">
        <span className="mr-2 text-xs uppercase text-muted md:hidden">
          Ordered
        </span>
        {line.quantity_ordered}
      </td>
      <td className="block px-0 py-1 tabular-nums text-secondary md:table-cell md:px-4 md:py-3 md:text-right">
        <span className="mr-2 text-xs uppercase text-muted md:hidden">
          Received
        </span>
        {line.quantity_received}
      </td>
      <td className="block px-0 py-1 font-semibold tabular-nums text-po-partial md:table-cell md:px-4 md:py-3 md:text-right">
        <span className="mr-2 text-xs uppercase text-muted md:hidden">
          Outstanding
        </span>
        {remaining}
      </td>
      <td className="block px-0 pt-3 md:table-cell md:px-4 md:py-3">
        <label
          htmlFor={`received-quantity-${line.id}`}
          className="mb-1 block text-xs font-medium text-secondary md:hidden"
        >
          Received quantity
        </label>
        <div className="flex flex-wrap items-center gap-2">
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
            className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15 md:w-28"
            {...quantityRegistration}
          />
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
        {receivedQuantity > 0 && !isOverReceiving && (
          <p className="mt-1 text-xs tabular-nums text-in-stock">
            After receipt: {afterReceipt} / {line.quantity_ordered}
          </p>
        )}
        {isOverReceiving && !quantityError && (
          <p role="alert" className="mt-1 text-xs font-medium text-out-of-stock">
            Cannot exceed outstanding quantity of {remaining}.
          </p>
        )}
        {quantityError && (
          <p
            id={`received-quantity-${line.id}-error`}
            role="alert"
            className="mt-1 max-w-52 text-xs font-medium text-out-of-stock"
          >
            {quantityError}
          </p>
        )}
        {product?.tracks_serial === 1 && receivedQuantity > 0 && (
          <div className="mt-2">
            <SerialInput
              id={`received-serials-${line.id}`}
              label={`Serial numbers for ${product.name}`}
              value={serials}
              quantity={receivedQuantity}
              onChange={onSerialsChange}
              error={serialsError}
              disabled={disabled}
            />
          </div>
        )}
      </td>
    </tr>
  )
}

import { ProductPicker } from '@/components/shared/ProductPicker'
import { SerialInput } from '@/components/shared/SerialInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Product } from '@/features/products/types'

interface AdjustLineRowProps {
  index: number
  product: Product | null
  countedQuantity: string | number
  serials: string[]
  products: Product[]
  search: string
  isLoading: boolean
  error: Error | null
  disabled: boolean
  disableRemove: boolean
  productError?: string
  countedQuantityError?: string
  serialsError?: string
  onSearchChange: (search: string) => void
  onProductChange: (product: Product) => void
  onCountedQuantityChange: (value: string) => void
  onSerialsChange: (serials: string[]) => void
  onRemove: () => void
}

export function AdjustLineRow({
  index,
  product,
  countedQuantity,
  serials,
  products,
  search,
  isLoading,
  error,
  disabled,
  disableRemove,
  productError,
  countedQuantityError,
  serialsError,
  onSearchChange,
  onProductChange,
  onCountedQuantityChange,
  onSerialsChange,
  onRemove,
}: AdjustLineRowProps) {
  const productId = `adjust-item-${index + 1}-product`
  const countedId = `adjust-item-${index + 1}-counted`
  const serialId = `adjust-item-${index + 1}-serials`
  const rawCount = String(countedQuantity ?? '')
  const hasCount = rawCount.trim() !== ''
  const parsedCount = hasCount ? Number(rawCount) : null
  const delta =
    product && parsedCount !== null && Number.isFinite(parsedCount)
      ? parsedCount - product.quantity_on_hand
      : null

  return (
    <div
      role="group"
      aria-label={`Adjustment line ${index + 1}`}
      className="grid gap-3 rounded-lg border border-border bg-surface-subtle/40 p-3 sm:grid-cols-[minmax(0,2fr)_7rem_9rem_7rem_auto] sm:items-end"
    >
      <div className="space-y-1.5">
        <label
          htmlFor={productId}
          className="text-xs font-medium text-secondary"
        >
          Product
        </label>
        <ProductPicker
          id={productId}
          products={products}
          value={product}
          search={search}
          onValueChange={onProductChange}
          onSearchChange={onSearchChange}
          isLoading={isLoading}
          error={error}
          disabled={disabled}
          ariaInvalid={Boolean(productError)}
        />
        {productError && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {productError}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-secondary">On hand</p>
        <div className="flex h-10 items-center rounded-md border border-border bg-surface-subtle px-3 text-sm font-medium tabular-nums text-foreground">
          {product ? product.quantity_on_hand : '—'}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={countedId}
          className="text-xs font-medium text-secondary"
        >
          Counted qty
        </label>
        <Input
          id={countedId}
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          aria-label={`Counted quantity for line ${index + 1}`}
          aria-invalid={Boolean(countedQuantityError)}
          disabled={disabled}
          className="tabular-nums"
          value={rawCount}
          onChange={(event) => onCountedQuantityChange(event.currentTarget.value)}
        />
        {countedQuantityError && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {countedQuantityError}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-secondary">Delta</p>
        <div
          aria-label={`Delta for line ${index + 1}`}
          className={`flex h-10 items-center rounded-md border px-3 font-mono text-sm font-semibold tabular-nums ${
            delta === null
              ? 'border-border bg-surface-subtle text-muted'
              : delta > 0
                ? 'border-in-stock-border bg-in-stock-bg text-in-stock'
                : delta < 0
                  ? 'border-out-of-stock-border bg-out-of-stock-bg text-out-of-stock'
                  : 'border-border bg-surface-subtle text-secondary'
          }`}
        >
          {delta === null ? '—' : delta > 0 ? `+${delta}` : String(delta)}
        </div>
      </div>

      <Button
        type="button"
        variant="ghost"
        aria-label={`Remove adjustment line ${index + 1}`}
        disabled={disabled || disableRemove}
        onClick={onRemove}
        className="justify-self-start text-destructive hover:bg-out-of-stock-bg hover:text-out-of-stock sm:justify-self-end"
      >
        Remove
      </Button>

      {product?.tracks_serial === 1 && delta !== null && delta !== 0 && (
        <SerialInput
          id={serialId}
          label={`Serial numbers for adjustment line ${index + 1}`}
          value={serials}
          quantity={Math.abs(delta)}
          helperText={
            delta > 0
              ? 'New serials to add into stock'
              : 'Existing IN_STOCK serials to remove'
          }
          onChange={onSerialsChange}
          error={serialsError}
          disabled={disabled}
        />
      )}
    </div>
  )
}

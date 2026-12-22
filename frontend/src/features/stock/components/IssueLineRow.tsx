import { ProductPicker } from '@/components/shared/ProductPicker'
import { SerialInput } from '@/components/shared/SerialInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Product } from '@/features/products/types'

interface IssueLineRowProps {
  index: number
  product: Product | null
  quantity: number
  serials: string[]
  products: Product[]
  search: string
  isLoading: boolean
  error: Error | null
  disabled: boolean
  productError?: string
  quantityError?: string
  serialsError?: string
  onSearchChange: (search: string) => void
  onProductChange: (product: Product) => void
  onQuantityChange: (quantity: number) => void
  onSerialsChange: (serials: string[]) => void
  onRemove: () => void
}

export function IssueLineRow({
  index,
  product,
  quantity,
  serials,
  products,
  search,
  isLoading,
  error,
  disabled,
  productError,
  quantityError,
  serialsError,
  onSearchChange,
  onProductChange,
  onQuantityChange,
  onSerialsChange,
  onRemove,
}: IssueLineRowProps) {
  const productId = `line-item-${index + 1}-product`
  const quantityId = `line-item-${index + 1}-quantity`
  const serialInputId = `line-item-${index + 1}-serials`
  const productErrorId = `${productId}-error`
  const quantityErrorId = `${quantityId}-error`

  return (
    <div
      role="group"
      aria-label={`Line item ${index + 1}`}
      className="grid gap-3 rounded-lg border border-border bg-surface-subtle/40 p-3 sm:grid-cols-[minmax(0,2fr)_minmax(7rem,1fr)_auto] sm:items-end"
    >
      <div className="space-y-1.5">
        <label
          htmlFor={productId}
          className="text-xs font-medium text-secondary"
        >
          Product
        </label>
        <div>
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
            ariaDescribedBy={productError ? productErrorId : undefined}
          />
          {product && (
            <p className="mt-1 text-xs tabular-nums text-muted">
              On hand: {product.quantity_on_hand}
            </p>
          )}
          {productError && (
            <p
              id={productErrorId}
              role="alert"
              className="mt-1 text-xs font-medium text-destructive"
            >
              {productError}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={quantityId}
          className="text-xs font-medium text-secondary"
        >
          Quantity
        </label>
        <Input
          id={quantityId}
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          aria-label={`Quantity for line item ${index + 1}`}
          aria-invalid={Boolean(quantityError)}
          aria-describedby={quantityError ? quantityErrorId : undefined}
          disabled={disabled}
          className="tabular-nums"
          value={quantity}
          onChange={(event) =>
            onQuantityChange(
              event.currentTarget.value === ''
                ? 0
                : Number(event.currentTarget.value),
            )
          }
        />
        {quantityError && (
          <p
            id={quantityErrorId}
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {quantityError}
          </p>
        )}
      </div>

      <Button
        type="button"
        variant="ghost"
        aria-label={`Remove line item ${index + 1}`}
        disabled={disabled}
        onClick={onRemove}
        className="justify-self-start text-destructive hover:bg-out-of-stock-bg hover:text-out-of-stock sm:justify-self-end"
      >
        Remove
      </Button>

      {product?.tracks_serial === 1 && (
        <SerialInput
          id={serialInputId}
          label={`Serial numbers for line item ${index + 1}`}
          value={serials}
          quantity={quantity}
          onChange={onSerialsChange}
          error={serialsError}
          disabled={disabled}
        />
      )}
    </div>
  )
}

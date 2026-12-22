import { useRef } from 'react'
import { ProductPicker } from '@/components/shared/ProductPicker'
import { SerialInput } from '@/components/shared/SerialInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Product } from '@/features/products/types'

export interface LineItemValue {
  key: string
  product: Product | null
  quantity: number
  unitCost?: string
  serials?: string[]
}

interface LineItemsEditorProps {
  value: LineItemValue[]
  onChange: (value: LineItemValue[]) => void
  products: Product[]
  search: string
  onSearchChange: (search: string) => void
  isLoading?: boolean
  error?: Error | null
  showUnitCost?: boolean
  showOnHand?: boolean
  lineErrors?: Record<number, string>
  fieldErrors?: Record<
    number,
    Partial<Record<'product' | 'quantity' | 'unitCost', string>>
  >
  disabled?: boolean
  idPrefix?: string
}

export function LineItemsEditor({
  value,
  onChange,
  products,
  search,
  onSearchChange,
  isLoading = false,
  error = null,
  showUnitCost = false,
  showOnHand = false,
  lineErrors = {},
  fieldErrors = {},
  disabled = false,
  idPrefix = 'line-item',
}: LineItemsEditorProps) {
  const nextKey = useRef(0)

  function createRowKey() {
    let key: string
    do {
      nextKey.current += 1
      key = `line-item-${nextKey.current}`
    } while (value.some((item) => item.key === key))
    return key
  }

  function updateItem(
    key: string,
    changes: Partial<
      Pick<LineItemValue, 'product' | 'quantity' | 'unitCost' | 'serials'>
    >,
  ) {
    onChange(
      value.map((item) =>
        item.key === key ? { ...item, ...changes } : item,
      ),
    )
  }

  return (
    <div className="space-y-3">
      {value.map((item, index) => {
        const productId = `${idPrefix}-${index + 1}-product`
        const quantityId = `${idPrefix}-${index + 1}-quantity`
        const unitCostId = `${idPrefix}-${index + 1}-unit-cost`
        const serialInputId = `${idPrefix}-${index + 1}-serials`
        const productError = fieldErrors[index]?.product
        const lineError = lineErrors[index]
        const quantityError =
          fieldErrors[index]?.quantity ??
          (lineError && !lineError.toLowerCase().includes('serial')
            ? lineError
            : undefined)
        const unitCostError = fieldErrors[index]?.unitCost
        const productErrorId = `${productId}-error`
        const quantityErrorId = `${quantityId}-error`
        const unitCostErrorId = `${unitCostId}-error`

        return (
          <div
            key={item.key}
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
                  value={item.product}
                  search={search}
                  onValueChange={(product) =>
                    updateItem(item.key, { product })
                  }
                  onSearchChange={onSearchChange}
                  isLoading={isLoading}
                  error={error}
                  disabled={disabled}
                  ariaInvalid={Boolean(productError)}
                  ariaDescribedBy={productError ? productErrorId : undefined}
                />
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
                aria-label={`Quantity for line item ${index + 1}`}
                aria-invalid={Boolean(quantityError)}
                aria-describedby={quantityError ? quantityErrorId : undefined}
                disabled={disabled}
                className="tabular-nums"
                value={item.quantity}
                onChange={(event) =>
                  updateItem(item.key, {
                    quantity:
                      event.currentTarget.value === ''
                        ? 0
                        : event.currentTarget.valueAsNumber,
                  })
                }
              />
              {showOnHand && item.product && (
                <p className="text-xs tabular-nums text-muted">
                  On hand: {item.product.quantity_on_hand}
                </p>
              )}
              {quantityError && (
                <p id={quantityErrorId} role="alert" className="text-xs font-medium text-destructive">
                  {quantityError}
                </p>
              )}
            </div>

            {showUnitCost && (
              <div className="space-y-1.5">
                <label
                  htmlFor={unitCostId}
                  className="text-xs font-medium text-secondary"
                >
                  Unit cost
                </label>
                <Input
                  id={unitCostId}
                  type="number"
                  min={0}
                  step="0.01"
                  aria-label={`Unit cost for line item ${index + 1}`}
                  aria-invalid={Boolean(unitCostError)}
                  aria-describedby={unitCostError ? unitCostErrorId : undefined}
                  disabled={disabled}
                  className="tabular-nums"
                  value={item.unitCost ?? ''}
                  onChange={(event) =>
                    updateItem(item.key, {
                      unitCost: event.currentTarget.value,
                    })
                  }
                />
                {unitCostError && (
                  <p
                    id={unitCostErrorId}
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {unitCostError}
                  </p>
                )}
              </div>
            )}

            {item.product?.tracks_serial === 1 && (
              <SerialInput
                id={serialInputId}
                label={`Serial numbers for line item ${index + 1}`}
                value={item.serials ?? []}
                quantity={item.quantity}
                onChange={(serials) =>
                  updateItem(item.key, { serials })
                }
                disabled={disabled}
                error={
                  lineErrors[index]?.toLowerCase().includes('serial')
                    ? lineErrors[index]
                    : undefined
                }
              />
            )}

            <Button
              type="button"
              variant="ghost"
              aria-label={`Remove line item ${index + 1}`}
              disabled={disabled}
              onClick={() =>
                onChange(value.filter((current) => current.key !== item.key))
              }
              className="justify-self-start text-destructive hover:bg-out-of-stock-bg hover:text-out-of-stock sm:justify-self-end"
            >
              Remove
            </Button>
          </div>
        )
      })}

      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => {
          const item: LineItemValue = {
            key: createRowKey(),
            product: null,
            quantity: 1,
          }
          onChange([
            ...value,
            showUnitCost ? { ...item, unitCost: '' } : item,
          ])
        }}
      >
        Add item
      </Button>
    </div>
  )
}

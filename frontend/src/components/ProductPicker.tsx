import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { PulseDots } from '@/components/ui/xevrion-loader-set'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { Product } from '@/features/products/types'

interface ProductPickerProps {
  id?: string
  products: Product[]
  value: Product | null
  search: string
  onValueChange: (product: Product) => void
  onSearchChange: (search: string) => void
  isLoading?: boolean
  error?: Error | null
  placeholder?: string
  disabled?: boolean
  ariaLabel?: string
  ariaInvalid?: boolean
  ariaDescribedBy?: string
}

export function ProductPicker({
  id,
  products,
  value,
  search,
  onValueChange,
  onSearchChange,
  isLoading = false,
  error = null,
  placeholder = 'Select a product',
  disabled = false,
  ariaLabel = 'Select product',
  ariaInvalid,
  ariaDescribedBy,
}: ProductPickerProps) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          id={id}
          variant="outline"
          role="combobox"
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          disabled={disabled}
            className="w-full justify-between font-normal aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15"
          >
            <span className="truncate text-left">
              {value ? `${value.sku} - ${value.name}` : placeholder}
            </span>
            <span aria-hidden="true" className="ml-2 text-muted">
              ▾
            </span>
          </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0"
      >
        <Command shouldFilter={false} label="Search products">
          <CommandInput
            aria-label="Search products"
            placeholder="Search by SKU or product name..."
            value={search}
            onValueChange={onSearchChange}
            disabled={disabled}
          />
          <CommandList id="product-picker-listbox" role="listbox">
            {isLoading && (
              <div
                role="status"
                aria-label="Searching products..."
                className="flex items-center justify-center gap-3 px-3 py-6 text-sm text-muted"
              >
                <PulseDots
                  label="Searching products..."
                  className="text-foreground"
                  decorative
                />
                <span>Searching products...</span>
              </div>
            )}
            {error && (
              <div role="alert" className="px-3 py-4 text-sm text-destructive">
                {error.message || 'Products could not be loaded.'}
              </div>
            )}
            {!isLoading && !error && products.length === 0 && (
              <CommandEmpty>No products found.</CommandEmpty>
            )}
            {!error &&
              products.map((product) => (
                <CommandItem
                  key={product.id}
                  value={String(product.id)}
                  disabled={disabled}
                  onSelect={() => {
                    onValueChange(product)
                    setOpen(false)
                  }}
                  className="cursor-pointer"
                >
                  <span className="font-mono text-xs font-medium">{product.sku}</span>
                  <span className="ml-2 truncate text-secondary">
                    {product.name}
                  </span>
                </CommandItem>
              ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

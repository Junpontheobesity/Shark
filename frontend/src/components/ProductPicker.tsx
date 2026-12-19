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
import type { Product } from '@/types/product'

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
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          <span className="truncate text-left">
            {value ? `${value.sku} - ${value.name}` : placeholder}
          </span>
          <span aria-hidden="true" className="ml-2 text-slate-500">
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
          />
          <CommandList id="product-picker-listbox" role="listbox">
            {isLoading && (
              <div
                role="status"
                aria-label="Searching products..."
                className="flex items-center justify-center gap-3 px-3 py-6 text-sm text-slate-600"
              >
                <PulseDots
                  label="Searching products..."
                  className="text-slate-950"
                  decorative
                />
                <span>Searching products...</span>
              </div>
            )}
            {error && (
              <div role="alert" className="px-3 py-4 text-sm text-red-700">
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
                  onSelect={() => {
                    onValueChange(product)
                    setOpen(false)
                  }}
                  className="cursor-pointer"
                >
                  <span className="font-medium">{product.sku}</span>
                  <span className="ml-2 truncate text-slate-600">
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

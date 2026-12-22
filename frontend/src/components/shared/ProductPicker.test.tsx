import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { ProductPicker } from './ProductPicker'
import type { Product } from '@/features/products/types'

const originalResizeObserver = globalThis.ResizeObserver
const originalScrollIntoView = Element.prototype.scrollIntoView

class TestResizeObserver implements ResizeObserver {
  constructor(_callback: ResizeObserverCallback) {}

  observe(_target: Element): void {}

  unobserve(_target: Element): void {}

  disconnect(): void {}
}

beforeAll(() => {
  globalThis.ResizeObserver = TestResizeObserver
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    value: vi.fn(),
    configurable: true,
  })
})

afterAll(() => {
  globalThis.ResizeObserver = originalResizeObserver
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    value: originalScrollIntoView,
    configurable: true,
  })
})

const product: Product = {
  id: 8,
  sku: 'PHONE-008',
  name: 'Smartphone 8',
  unit_cost: '199.00',
  quantity_on_hand: 12,
  is_active: true,
}

function renderPicker(
  overrides: Partial<{
    products: Product[]
    value: Product | null
    search: string
    isLoading: boolean
    error: Error | null
    disabled: boolean
    ariaInvalid: boolean
    ariaDescribedBy: string
  }> = {},
) {
  const onValueChange = vi.fn()
  const onSearchChange = vi.fn()
  render(
    <ProductPicker
      products={[product]}
      value={null}
      search=""
      isLoading={false}
      error={null}
      disabled={false}
      ariaInvalid={false}
      ariaDescribedBy=""
      onValueChange={onValueChange}
      onSearchChange={onSearchChange}
      {...overrides}
    />,
  )
  return { onValueChange, onSearchChange }
}

describe('ProductPicker', () => {
  it('selects a product from the searchable options', async () => {
    const user = userEvent.setup()
    const { onValueChange } = renderPicker()

    const trigger = screen.getByRole('combobox', { name: 'Select product' })
    await user.click(trigger)
    const option = screen.getByRole('option', { name: /PHONE-008.*Smartphone 8/ })

    expect(option).toHaveAttribute('data-disabled', 'false')
    expect(option).toHaveClass('data-[disabled=true]:pointer-events-none')
    expect(option).not.toHaveClass('data-[disabled]:pointer-events-none')

    await user.click(option)

    expect(onValueChange).toHaveBeenCalledWith(product)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('reports search text changes to its caller', async () => {
    const user = userEvent.setup()
    const onSearchChange = vi.fn()
    function ControlledPicker() {
      const [search, setSearch] = useState('')
      return (
        <ProductPicker
          products={[product]}
          value={null}
          search={search}
          isLoading={false}
          error={null}
          onValueChange={vi.fn()}
          onSearchChange={(value) => {
            onSearchChange(value)
            setSearch(value)
          }}
        />
      )
    }

    render(<ControlledPicker />)

    await user.click(screen.getByRole('combobox', { name: 'Select product' }))
    await user.type(screen.getByRole('combobox', { name: 'Search products' }), 'cable')

    expect(onSearchChange).toHaveBeenLastCalledWith('cable')
  })

  it('shows loading instead of the empty state while searching', async () => {
    const user = userEvent.setup()
    renderPicker({ products: [], isLoading: true })

    await user.click(screen.getByRole('combobox', { name: 'Select product' }))

    expect(
      screen.getByRole('status', { name: 'Searching products...' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('No products found.')).not.toBeInTheDocument()
  })

  it('shows an empty state when no products match', async () => {
    const user = userEvent.setup()
    renderPicker({ products: [] })

    await user.click(screen.getByRole('combobox', { name: 'Select product' }))

    expect(await screen.findByText('No products found.')).toBeInTheDocument()
  })

  it('shows product search errors explicitly', async () => {
    const user = userEvent.setup()
    renderPicker({ products: [], error: new Error('Product search failed') })

    await user.click(screen.getByRole('combobox', { name: 'Select product' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Product search failed')
  })

  it('keeps the selected product label when it is outside current results', () => {
    renderPicker({ products: [], value: product })

    expect(
      screen.getByRole('combobox', { name: 'Select product' }),
    ).toHaveTextContent('PHONE-008 - Smartphone 8')
  })

  it('exposes an associated field error on the product control', () => {
    renderPicker({
      ariaInvalid: true,
      ariaDescribedBy: 'product-error',
    })

    expect(screen.getByRole('combobox', { name: 'Select product' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByRole('combobox', { name: 'Select product' })).toHaveAttribute(
      'aria-describedby',
      'product-error',
    )
  })
})

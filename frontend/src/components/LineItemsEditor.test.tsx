import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { LineItemValue } from './LineItemsEditor'
import { LineItemsEditor } from './LineItemsEditor'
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

const phone: Product = {
  id: 8,
  sku: 'PHONE-008',
  name: 'Smartphone 8',
  unit_cost: '199.00',
  quantity_on_hand: 12,
  is_active: true,
  tracks_serial: 1,
}

const cable: Product = {
  id: 9,
  sku: 'CABLE-009',
  name: 'USB-C Cable',
  unit_cost: '8.50',
  quantity_on_hand: 40,
  is_active: true,
  tracks_serial: 0,
}

function renderEditor(
  initialValue: LineItemValue[],
  options: {
    showUnitCost?: boolean
    showOnHand?: boolean
    lineErrors?: Record<number, string>
    fieldErrors?: Record<
      number,
      Partial<Record<'product' | 'quantity' | 'unitCost', string>>
    >
    disabled?: boolean
  } = {},
) {
  function ControlledEditor() {
    const [value, setValue] = useState(initialValue)
    const [search, setSearch] = useState('')

    return (
      <LineItemsEditor
        value={value}
        onChange={setValue}
        products={[phone, cable]}
        search={search}
        onSearchChange={setSearch}
        isLoading={false}
        error={null}
        showUnitCost={options.showUnitCost}
        showOnHand={options.showOnHand}
        lineErrors={options.lineErrors}
        fieldErrors={options.fieldErrors}
        disabled={options.disabled}
      />
    )
  }

  return render(<ControlledEditor />)
}

describe('LineItemsEditor', () => {
  it('adds a new row with an initial quantity', async () => {
    const user = userEvent.setup()
    renderEditor([])

    await user.click(screen.getByRole('button', { name: 'Add item' }))

    const row = screen.getByRole('group', { name: 'Line item 1' })
    expect(
      within(row).getByRole('spinbutton', { name: 'Quantity for line item 1' }),
    ).toHaveValue(1)
  })

  it('edits one row without changing the product or quantity in another row', async () => {
    const user = userEvent.setup()
    renderEditor([
      { key: 'first', product: null, quantity: 1 },
      { key: 'second', product: null, quantity: 4 },
    ])

    const firstRow = screen.getByRole('group', { name: 'Line item 1' })
    await user.click(
      within(firstRow).getByRole('combobox', { name: 'Select product' }),
    )
    await user.click(
      screen.getByRole('option', { name: /PHONE-008.*Smartphone 8/ }),
    )
    const secondRow = screen.getByRole('group', { name: 'Line item 2' })
    await user.click(
      within(secondRow).getByRole('combobox', { name: 'Select product' }),
    )
    await user.click(
      screen.getByRole('option', { name: /CABLE-009.*USB-C Cable/ }),
    )
    await user.clear(
      within(firstRow).getByRole('spinbutton', {
        name: 'Quantity for line item 1',
      }),
    )
    await user.type(
      within(firstRow).getByRole('spinbutton', {
        name: 'Quantity for line item 1',
      }),
      '3',
    )

    expect(
      within(firstRow).getByRole('combobox', { name: 'Select product' }),
    ).toHaveTextContent('PHONE-008 - Smartphone 8')
    expect(
      within(firstRow).getByRole('spinbutton', {
        name: 'Quantity for line item 1',
      }),
    ).toHaveValue(3)
    expect(
      within(secondRow).getByRole('combobox', { name: 'Select product' }),
    ).toHaveTextContent('CABLE-009 - USB-C Cable')
    expect(
      within(secondRow).getByRole('spinbutton', {
        name: 'Quantity for line item 2',
      }),
    ).toHaveValue(4)
  })

  it('removes only the selected row', async () => {
    const user = userEvent.setup()
    renderEditor([
      { key: 'first', product: phone, quantity: 2 },
      { key: 'second', product: cable, quantity: 4 },
    ])

    await user.click(
      within(screen.getByRole('group', { name: 'Line item 1' })).getByRole(
        'button',
        { name: 'Remove line item 1' },
      ),
    )

    const remainingRow = screen.getByRole('group', { name: 'Line item 1' })
    expect(screen.getAllByRole('group', { name: /Line item/ })).toHaveLength(1)
    expect(
      within(remainingRow).getByRole('combobox', { name: 'Select product' }),
    ).toHaveTextContent('CABLE-009 - USB-C Cable')
    expect(
      within(remainingRow).getByRole('spinbutton', {
        name: 'Quantity for line item 1',
      }),
    ).toHaveValue(4)
  })

  it('renders unit cost only when the optional column is enabled', () => {
    const initialValue = [{ key: 'first', product: phone, quantity: 1 }]
    const { unmount } = renderEditor(initialValue, { showUnitCost: true })

    expect(
      screen.getByRole('spinbutton', { name: 'Unit cost for line item 1' }),
    ).toBeInTheDocument()

    unmount()
    renderEditor(initialValue)

    expect(
      screen.queryByRole('spinbutton', { name: 'Unit cost for line item 1' }),
    ).not.toBeInTheDocument()
  })

  it('shows serial count for tracked products and omits it for quantity-only products', async () => {
    renderEditor([
      { key: 'tracked', product: phone, quantity: 3 },
      { key: 'quantity', product: cable, quantity: 2 },
    ])

    const trackedRow = screen.getByRole('group', { name: 'Line item 1' })
    const quantityRow = screen.getByRole('group', { name: 'Line item 2' })
    const serialInput = within(trackedRow).getByLabelText(
      'Serial numbers for line item 1',
    )

    fireEvent.change(serialInput, {
      target: { value: ' phone-a\nphone-b ' },
    })

    expect(
      within(trackedRow).getByText('2 / 3 serials entered'),
    ).toBeInTheDocument()
    expect(
      within(quantityRow).queryByLabelText('Serial numbers for line item 2'),
    ).not.toBeInTheDocument()
  })

  it('shows on-hand quantity and a matching line error', () => {
    renderEditor(
      [{ key: 'first', product: phone, quantity: 13 }],
      {
        showOnHand: true,
        lineErrors: {
          0: 'Insufficient stock for Smartphone 8: 12 available, 13 requested.',
        },
      },
    )

    const row = screen.getByRole('group', { name: 'Line item 1' })
    expect(within(row).getByText('On hand: 12')).toBeInTheDocument()
    expect(
      within(row).getByRole('alert'),
    ).toHaveTextContent(
      'Insufficient stock for Smartphone 8: 12 available, 13 requested.',
    )
  })

  it('associates field errors with each line item control', () => {
    renderEditor(
      [
        { key: 'first', product: null, quantity: 0, unitCost: '-1' },
        { key: 'second', product: null, quantity: 1, unitCost: '2.00' },
      ],
      {
        showUnitCost: true,
        fieldErrors: {
          0: {
            product: 'Select a product',
            quantity: 'Quantity must be greater than zero',
            unitCost: 'Unit cost cannot be negative',
          },
          1: { product: 'Select a product' },
        },
      },
    )

    const firstRow = screen.getByRole('group', { name: 'Line item 1' })
    const firstProduct = within(firstRow).getByRole('combobox', {
      name: 'Select product',
    })
    expect(firstProduct).toHaveAttribute('aria-invalid', 'true')
    expect(firstProduct).toHaveAttribute(
      'aria-describedby',
      'line-item-1-product-error',
    )
    expect(
      within(firstRow).getByText('Select a product', { selector: 'p' }),
    ).toHaveAttribute('id', 'line-item-1-product-error')

    const quantity = within(firstRow).getByRole('spinbutton', {
      name: 'Quantity for line item 1',
    })
    expect(quantity).toHaveAttribute('aria-describedby', 'line-item-1-quantity-error')
    expect(
      within(firstRow).getByText('Quantity must be greater than zero'),
    ).toHaveAttribute('id', 'line-item-1-quantity-error')

    const unitCost = within(firstRow).getByRole('spinbutton', {
      name: 'Unit cost for line item 1',
    })
    expect(unitCost).toHaveAttribute(
      'aria-describedby',
      'line-item-1-unit-cost-error',
    )
    expect(
      within(firstRow).getByText('Unit cost cannot be negative'),
    ).toHaveAttribute('id', 'line-item-1-unit-cost-error')

    const secondRow = screen.getByRole('group', { name: 'Line item 2' })
    expect(
      within(secondRow).getByRole('combobox', { name: 'Select product' }),
    ).toHaveAttribute('aria-describedby', 'line-item-2-product-error')
  })

  it('disables every line-item input and action when requested', () => {
    renderEditor(
      [{ key: 'first', product: phone, quantity: 2, unitCost: '199.00' }],
      { showUnitCost: true, disabled: true },
    )

    const row = screen.getByRole('group', { name: 'Line item 1' })
    expect(
      within(row).getByRole('combobox', { name: 'Select product' }),
    ).toBeDisabled()
    expect(
      within(row).getByRole('spinbutton', {
        name: 'Quantity for line item 1',
      }),
    ).toBeDisabled()
    expect(
      within(row).getByRole('spinbutton', {
        name: 'Unit cost for line item 1',
      }),
    ).toBeDisabled()
    expect(
      within(row).getByLabelText('Serial numbers for line item 1'),
    ).toBeDisabled()
    expect(
      within(row).getByRole('button', { name: 'Remove line item 1' }),
    ).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Add item' })).toBeDisabled()
  })
})

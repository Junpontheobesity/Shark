import { fireEvent, render, screen } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'
import { InputField, NumberField, SelectField, TextareaField } from './FormField'

function NameFieldForm() {
  const { control } = useForm<{ name: string }>({
    defaultValues: { name: '' },
  })

  return (
    <form>
      <InputField
        control={control}
        name="name"
        label="Name"
        description="Your name"
      />
    </form>
  )
}

describe('FormField wrappers', () => {
  it('uses unique label and description IDs across forms with the same field name', () => {
    render(
      <>
        <NameFieldForm />
        <NameFieldForm />
      </>,
    )

    const fields = screen.getAllByRole('textbox')
    const ids = fields.map((field) => field.id)

    expect(new Set(ids).size).toBe(2)
    expect(
      fields.every(
        (field) => field.getAttribute('aria-describedby') === `${field.id}-description`,
      ),
    ).toBe(true)
  })

  it('associates both description and validation error text with an input', () => {
    function FieldForm() {
      const { control, setError } = useForm<{ sku: string }>({
        defaultValues: { sku: '' },
      })

      return (
        <form>
          <InputField
            control={control}
            name="sku"
            label="SKU"
            description="Use a unique inventory code"
            required
          />
          <button
            type="button"
            onClick={() => setError('sku', { message: 'SKU is required' })}
          >
            Validate
          </button>
        </form>
      )
    }

    render(<FieldForm />)
    fireEvent.click(screen.getByRole('button', { name: 'Validate' }))

    const input = screen.getByRole('textbox', { name: /SKU/ })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-required', 'true')
    expect(input).toHaveAccessibleDescription(
      'Use a unique inventory code SKU is required',
    )
  })

  it('applies field relationships to number, select, and textarea controls', () => {
    function FieldForm() {
      const { control } = useForm<{
        quantity: number
        category: string
        note: string
      }>({
        defaultValues: { quantity: 0, category: '', note: '' },
      })

      return (
        <form>
          <NumberField
            control={control}
            name="quantity"
            label="Quantity"
            description="Whole units"
          />
          <SelectField
            control={control}
            name="category"
            label="Category"
            description="Catalog category"
            options={[{ value: '1', label: 'Phones' }]}
          />
          <TextareaField
            control={control}
            name="note"
            label="Note"
            description="Optional context"
          />
        </form>
      )
    }

    render(<FieldForm />)

    expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toHaveAttribute(
      'aria-describedby',
    )
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveAttribute(
      'aria-describedby',
    )
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveAttribute(
      'aria-describedby',
    )
  })
})

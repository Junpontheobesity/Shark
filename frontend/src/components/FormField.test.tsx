import { render, screen } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'
import { InputField } from './FormField'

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
})

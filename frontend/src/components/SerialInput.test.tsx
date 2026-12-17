import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SerialInput } from './SerialInput'

describe('SerialInput', () => {
  it('syncs its text area when the external serial value changes', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <SerialInput
        id="serial-input"
        label="Serial numbers"
        value={['SERIAL-001']}
        quantity={2}
        onChange={onChange}
      />,
    )

    rerender(
      <SerialInput
        id="serial-input"
        label="Serial numbers"
        value={['SERIAL-001', 'SERIAL-002']}
        quantity={2}
        onChange={onChange}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Serial numbers' })).toHaveValue(
      'SERIAL-001\nSERIAL-002',
    )
  })

  it('normalizes entered serials and reports the entered count', () => {
    const onChange = vi.fn()
    function ControlledSerialInput() {
      const [value, setValue] = useState<string[]>([])
      return (
        <SerialInput
          id="serial-input"
          label="Serial numbers"
          value={value}
          quantity={2}
          onChange={(nextValue) => {
            setValue(nextValue)
            onChange(nextValue)
          }}
        />
      )
    }

    render(<ControlledSerialInput />)

    fireEvent.change(screen.getByRole('textbox', { name: 'Serial numbers' }), {
      target: { value: ' serial-a \n\nserial-b' },
    })

    expect(onChange).toHaveBeenCalledWith(['SERIAL-A', 'SERIAL-B'])
    expect(screen.getByText('2 / 2 serials entered')).toBeInTheDocument()
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { CatalogImageField } from './CatalogImageField'

describe('CatalogImageField', () => {
  it('reports selected images and clears existing images', () => {
    const onChange = vi.fn()
    const onClear = vi.fn()

    render(
      <CatalogImageField
        existingName="camera.png"
        value={null}
        clearImage={false}
        onChange={onChange}
        onClear={onClear}
      />,
    )

    const input = screen.getByLabelText('Catalog image')
    const image = new File([new Uint8Array([137, 80, 78, 71])], 'camera.png', {
      type: 'image/png',
    })
    fireEvent.change(input, { target: { files: [image] } })

    expect(onChange).toHaveBeenCalledWith(image)
    expect(onClear).toHaveBeenCalledWith(false)

    fireEvent.click(screen.getByRole('button', { name: 'Remove image' }))
    expect(onClear).toHaveBeenCalledWith(true)
  })

  it('rejects unsupported image types', () => {
    const onChange = vi.fn()
    const onClear = vi.fn()
    render(
      <CatalogImageField
        value={null}
        clearImage={false}
        onChange={onChange}
        onClear={onClear}
      />,
    )

    const input = screen.getByLabelText('Catalog image')
    fireEvent.change(input, {
      target: {
        files: [
          new File(['text'], 'notes.txt', {
            type: 'text/plain',
          }),
        ],
      },
    })

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('Choose a JPEG, PNG, or WebP image.')).toBeTruthy()
  })
})

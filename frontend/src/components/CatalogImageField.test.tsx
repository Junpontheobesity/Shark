import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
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

  it('uses a selected local image instead of an existing preview', () => {
    const createObjectUrlDescriptor =
      Object.getOwnPropertyDescriptor(URL, 'createObjectURL')
    const revokeObjectUrlDescriptor =
      Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL')
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:selected-image'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
    const image = new File([new Uint8Array([137, 80, 78, 71])], 'selected.png', {
      type: 'image/png',
    })

    function Harness() {
      const [value, setValue] = useState<File | null>(null)
      return (
        <CatalogImageField
          existingName="existing.png"
          value={value}
          clearImage={false}
          onChange={setValue}
          onClear={vi.fn()}
        />
      )
    }

    render(
      <Harness />,
    )

    fireEvent.change(screen.getByLabelText('Catalog image'), {
      target: { files: [image] },
    })

    expect(screen.getByRole('img', { name: 'selected.png' })).toHaveAttribute(
      'src',
      'blob:selected-image',
    )

    if (createObjectUrlDescriptor) {
      Object.defineProperty(URL, 'createObjectURL', createObjectUrlDescriptor)
    } else {
      delete (URL as { createObjectURL?: unknown }).createObjectURL
    }
    if (revokeObjectUrlDescriptor) {
      Object.defineProperty(URL, 'revokeObjectURL', revokeObjectUrlDescriptor)
    } else {
      delete (URL as { revokeObjectURL?: unknown }).revokeObjectURL
    }
  })

  it('accepts a supported image dropped onto the upload area', () => {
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

    const file = new File(['image'], 'dropped.webp', {
      type: 'image/webp',
    })
    fireEvent.drop(screen.getByRole('button', {
      name: 'Choose catalog image',
    }), {
      dataTransfer: { files: [file] },
    })

    expect(onChange).toHaveBeenCalledWith(file)
    expect(onClear).toHaveBeenCalledWith(false)
  })

  it('rejects an image larger than 5 MB', () => {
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

    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', {
      type: 'image/png',
    })
    fireEvent.change(screen.getByLabelText('Catalog image'), {
      target: { files: [oversized] },
    })

    expect(onChange).not.toHaveBeenCalled()
    expect(onClear).not.toHaveBeenCalled()
    expect(screen.getByText('Image must be 5 MB or smaller.')).toBeTruthy()
  })

  it('does not expose an interactive upload area while disabled', () => {
    render(
      <CatalogImageField
        value={null}
        clearImage={false}
        onChange={vi.fn()}
        onClear={vi.fn()}
        disabled
      />,
    )

    expect(screen.getByLabelText('Catalog image')).toBeDisabled()
    expect(screen.getByRole('button', {
      name: 'Choose catalog image',
    })).toBeDisabled()
  })
})

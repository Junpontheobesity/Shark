import { useEffect, useState } from 'react'
import { apiClient } from '@/features/auth/api'

interface CatalogImageFieldProps {
  existingUrl?: string | null
  existingName?: string | null
  value: File | null
  clearImage: boolean
  onChange: (file: File | null) => void
  onClear: (clear: boolean) => void
  disabled?: boolean
}

const acceptedTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

export function CatalogImageField({
  existingUrl,
  existingName,
  value,
  clearImage,
  onChange,
  onClear,
  disabled = false,
}: CatalogImageFieldProps) {
  const [existingPreviewUrl, setExistingPreviewUrl] = useState<string | null>(null)
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!existingUrl || clearImage || value) {
      setExistingPreviewUrl(null)
      return
    }

    let objectUrl: string | null = null
    let active = true

    void apiClient
      .get<Blob>(existingUrl, { responseType: 'blob' })
      .then((response) => {
        if (!active) return
        objectUrl = URL.createObjectURL(response.data)
        setExistingPreviewUrl(objectUrl)
      })
      .catch(() => {
        if (active) setExistingPreviewUrl(null)
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [clearImage, existingUrl, value])

  useEffect(() => {
    if (!value) {
      setLocalPreviewUrl(null)
      return
    }

    if (typeof URL.createObjectURL !== 'function') return
    const objectUrl = URL.createObjectURL(value)
    setLocalPreviewUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [value])

  function handleFileChange(file: File | null) {
    setError(null)
    if (!file) {
      onChange(null)
      return
    }
    if (!acceptedTypes.has(file.type)) {
      setError('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.')
      return
    }
    onChange(file)
    onClear(false)
  }

  function removeImage() {
    onChange(null)
    onClear(true)
  }

  const previewUrl = localPreviewUrl ?? (!clearImage ? existingPreviewUrl : null)

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">
        Image
      </label>
      {previewUrl ? (
        <img
          src={previewUrl}
          alt={value?.name ?? existingName ?? 'Catalog image'}
          className="h-32 w-32 rounded-md border border-slate-200 object-cover"
        />
      ) : (
        <div className="flex h-32 w-32 items-center justify-center rounded-md border border-dashed border-slate-300 text-xs text-slate-500">
          {existingName && !clearImage ? existingName : 'No image'}
        </div>
      )}
      <input
        aria-label="Catalog image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={(event) =>
          handleFileChange(event.currentTarget.files?.[0] ?? null)
        }
        className="block w-full text-sm text-slate-700"
      />
      {(existingName || existingUrl || value) && !clearImage ? (
        <button
          type="button"
          disabled={disabled}
          onClick={removeImage}
          className="text-sm font-medium text-red-700 hover:underline"
        >
          Remove image
        </button>
      ) : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  )
}

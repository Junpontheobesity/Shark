import { useEffect, useRef, useState, type DragEvent } from 'react'
import { ImagePlus, Trash2, Upload } from 'lucide-react'
import { apiClient } from '@/features/auth/api'
import { Button } from '@/components/ui/button'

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
const maxImageSize = 5 * 1024 * 1024

export function CatalogImageField({
  existingUrl,
  existingName,
  value,
  clearImage,
  onChange,
  onClear,
  disabled = false,
}: CatalogImageFieldProps) {
  const [existingPreview, setExistingPreview] = useState<{
    existingUrl: string
    url: string
  } | null>(null)
  const [localPreview, setLocalPreview] = useState<{
    file: File
    url: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!existingUrl || clearImage || value) {
      return
    }

    let objectUrl: string | null = null
    let active = true

    void apiClient
      .get<Blob>(existingUrl, { responseType: 'blob' })
      .then((response) => {
        if (!active) return
        objectUrl = URL.createObjectURL(response.data)
        setExistingPreview({ existingUrl, url: objectUrl })
      })
      .catch(() => undefined)

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [clearImage, existingUrl, value])

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview.url)
    }
  }, [localPreview])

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
    if (file.size > maxImageSize) {
      setError('Image must be 5 MB or smaller.')
      return
    }
    if (typeof URL.createObjectURL === 'function') {
      try {
        setLocalPreview({
          file,
          url: URL.createObjectURL(file),
        })
      } catch {
        setLocalPreview(null)
      }
    } else {
      setLocalPreview(null)
    }
    onChange(file)
    onClear(false)
  }

  function openFilePicker() {
    if (!disabled) fileInputRef.current?.click()
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)
    if (disabled) return
    handleFileChange(event.dataTransfer.files?.[0] ?? null)
  }

  function removeImage() {
    setLocalPreview(null)
    onChange(null)
    onClear(true)
  }

  const localPreviewUrl =
    localPreview?.file === value ? localPreview.url : null
  const existingPreviewUrl =
    existingPreview &&
    existingPreview.existingUrl === existingUrl
      ? existingPreview.url
      : null
  const previewUrl =
    localPreviewUrl ?? (!clearImage ? existingPreviewUrl : null)

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-secondary">
        Image
      </label>
      <input
        ref={fileInputRef}
        aria-label="Catalog image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={(event) =>
          handleFileChange(event.currentTarget.files?.[0] ?? null)
        }
        className="hidden"
      />
      {previewUrl ? (
        <div className="space-y-2">
          <div className="relative h-32 w-32 overflow-hidden rounded-md border border-border bg-surface">
            <img
              src={previewUrl}
              alt={value?.name ?? existingName ?? 'Catalog image'}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled}
              onClick={openFilePicker}
              aria-label="Replace catalog image"
            >
              <Upload className="size-4" aria-hidden="true" />
              Replace
            </Button>
            {(existingName || existingUrl || value) && !clearImage ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled}
                onClick={removeImage}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Remove image
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            aria-label="Choose catalog image"
            disabled={disabled}
            onClick={openFilePicker}
            onDragEnter={(event) => {
              event.preventDefault()
              if (!disabled) setIsDragging(true)
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={[
              'flex h-32 w-full max-w-md flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed px-4 text-center transition-colors',
              isDragging
                ? 'border-primary bg-primary/5'
                : 'border-border-strong bg-surface-hover text-muted',
              disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-primary hover:bg-primary/5',
            ].join(' ')}
          >
            <span className="flex size-9 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
              <ImagePlus className="size-5 text-secondary" aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-secondary">Choose image or drop here</span>
            <span className="text-xs text-muted">JPEG, PNG, or WebP · 5 MB maximum</span>
          </button>
          {(existingName || existingUrl || value) && !clearImage ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={disabled}
              onClick={removeImage}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Remove image
            </Button>
          ) : null}
        </div>
      )}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  )
}

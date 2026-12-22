import { useEffect, useState } from 'react'
import { ImageIcon } from 'lucide-react'
import { apiClient } from '@/lib/apiClient'

interface CatalogImageProps {
  hasImage?: boolean
  imageUrl: string | null | undefined
  alt: string
  imageVersion?: string
}

interface LoadedImage {
  url: string
  imageUrl: string
  imageVersion: string | undefined
}

const thumbnailClassName =
  'h-10 w-10 shrink-0 rounded border border-border'

export function CatalogImage({
  hasImage,
  imageUrl,
  alt,
  imageVersion,
}: CatalogImageProps) {
  const effectiveImageUrl = hasImage === false ? null : imageUrl
  const [loadedImage, setLoadedImage] = useState<LoadedImage | null>(null)
  const [failedImage, setFailedImage] = useState<
    Pick<LoadedImage, 'imageUrl' | 'imageVersion'> | null
  >(null)

  useEffect(() => {
    if (!effectiveImageUrl) return

    let active = true
    let objectUrl: string | null = null

    void apiClient
      .get<Blob>(effectiveImageUrl, { responseType: 'blob' })
      .then((response) => {
        if (!active) return
        objectUrl = URL.createObjectURL(response.data)
        setLoadedImage({ url: objectUrl, imageUrl: effectiveImageUrl, imageVersion })
      })
      .catch(() => {
        if (active) setFailedImage({ imageUrl: effectiveImageUrl, imageVersion })
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [effectiveImageUrl, imageVersion])

  const currentImage =
    effectiveImageUrl !== null &&
    effectiveImageUrl !== undefined &&
    loadedImage !== null &&
    loadedImage.imageUrl === effectiveImageUrl &&
    loadedImage.imageVersion === imageVersion
      ? loadedImage
      : null
  const hasFailed =
    failedImage !== null &&
    failedImage.imageUrl === effectiveImageUrl &&
    failedImage.imageVersion === imageVersion
  const isLoading = Boolean(effectiveImageUrl && !currentImage && !hasFailed)

  if (!currentImage || hasFailed) {
    return (
      <div
        role="img"
        aria-label={`${alt} image placeholder`}
        aria-busy={isLoading || undefined}
        className={`${thumbnailClassName} flex items-center justify-center bg-surface-hover text-muted`}
      >
        <ImageIcon aria-hidden="true" className="size-4" />
      </div>
    )
  }

  return (
    <img
      src={currentImage.url}
      alt={alt}
      onError={() =>
        setFailedImage({
          imageUrl: currentImage.imageUrl,
          imageVersion: currentImage.imageVersion,
        })
      }
      className={`${thumbnailClassName} object-contain`}
    />
  )
}

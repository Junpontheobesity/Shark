import { useEffect, useState } from 'react'
import { ImageIcon } from 'lucide-react'
import { apiClient } from '@/features/auth/api'

interface CatalogImageProps {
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
  'h-10 w-10 shrink-0 rounded border border-slate-200'

export function CatalogImage({
  imageUrl,
  alt,
  imageVersion,
}: CatalogImageProps) {
  const [loadedImage, setLoadedImage] = useState<LoadedImage | null>(null)
  const [failedImage, setFailedImage] = useState<
    Pick<LoadedImage, 'imageUrl' | 'imageVersion'> | null
  >(null)

  useEffect(() => {
    if (!imageUrl) return

    let active = true
    let objectUrl: string | null = null

    void apiClient
      .get<Blob>(imageUrl, { responseType: 'blob' })
      .then((response) => {
        if (!active) return
        objectUrl = URL.createObjectURL(response.data)
        setLoadedImage({ url: objectUrl, imageUrl, imageVersion })
      })
      .catch(() => {
        if (active) setFailedImage({ imageUrl, imageVersion })
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [imageUrl, imageVersion])

  const currentImage =
    imageUrl !== null &&
    imageUrl !== undefined &&
    loadedImage !== null &&
    loadedImage.imageUrl === imageUrl &&
    loadedImage.imageVersion === imageVersion
      ? loadedImage
      : null
  const hasFailed =
    failedImage !== null &&
    failedImage.imageUrl === imageUrl &&
    failedImage.imageVersion === imageVersion
  const isLoading = Boolean(imageUrl && !currentImage && !hasFailed)

  if (!currentImage || hasFailed) {
    return (
      <div
        role="img"
        aria-label={`${alt} image placeholder`}
        aria-busy={isLoading || undefined}
        className={`${thumbnailClassName} flex items-center justify-center bg-slate-50 text-slate-400`}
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

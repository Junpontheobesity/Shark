import { cn } from '@/lib/utils'

interface SkeletonProps {
  className?: string
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none',
        className,
      )}
    />
  )
}

interface SkeletonLinesProps {
  label?: string
  title?: string
  detail?: string
  lines?: number
  className?: string
  decorative?: boolean
}

export function SkeletonLines({
  label = 'Loading',
  title,
  detail,
  lines = 2,
  className,
  decorative = false,
}: SkeletonLinesProps) {
  const count = Math.max(1, lines)

  return (
    <div
      role={decorative ? undefined : 'status'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      className={cn('flex flex-col gap-2', className)}
    >
      {Array.from({ length: count }, (_, index) => (
        <Skeleton
          key={index}
          className={cn('h-3', index === count - 1 && count > 1 ? 'w-2/3' : 'w-full')}
        />
      ))}
      {title && <span className="sr-only">{title}</span>}
      {detail && <span className="sr-only">{detail}</span>}
      {!decorative && !title && <span className="sr-only">{label}</span>}
    </div>
  )
}

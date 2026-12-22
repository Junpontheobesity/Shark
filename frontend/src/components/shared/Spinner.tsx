import { cn } from '@/lib/utils'

interface SpinnerProps {
  label?: string
  decorative?: boolean
  className?: string
}

export function Spinner({
  label = 'Loading',
  decorative = false,
  className,
}: SpinnerProps) {
  return (
    <span
      role={decorative ? undefined : 'status'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      className={cn('inline-flex items-center justify-center text-foreground', className)}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-full animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="2.5"
          className="opacity-20"
        />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {!decorative && <span className="sr-only">{label}</span>}
    </span>
  )
}

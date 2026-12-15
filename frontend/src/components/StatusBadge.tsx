import { Badge, type BadgeVariant } from '@/components/ui/badge'

const statusVariants: Record<string, BadgeVariant> = {
  ACTIVE: 'success',
  COMPLETED: 'success',
  RECEIVED: 'success',
  PARTIALLY_RECEIVED: 'warning',
  PENDING: 'warning',
  CANCELLED: 'destructive',
  INACTIVE: 'destructive',
  REJECTED: 'destructive',
  DRAFT: 'outline',
}

interface StatusBadgeProps {
  status: string
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.trim().toUpperCase()
  const label = normalized
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())

  return <Badge variant={statusVariants[normalized] ?? 'default'}>{label}</Badge>
}

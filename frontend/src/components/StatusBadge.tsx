import { Badge, type BadgeVariant } from '@/components/ui/badge'

const statusVariants: Record<string, BadgeVariant> = {
  ACTIVE: 'success',
  COMPLETED: 'success',
  RECEIVED: 'success',
  PARTIALLY_RECEIVED: 'warning',
  PENDING: 'warning',
  CANCELLED: 'destructive',
  INACTIVE: 'destructive',
  IN_STOCK: 'success',
  LOW_STOCK: 'warning',
  OUT_OF_STOCK: 'destructive',
  REJECTED: 'destructive',
  DRAFT: 'outline',
}

const statusLabels: Record<string, string> = {
  IN_STOCK: 'In Stock',
  LOW_STOCK: 'Low Stock',
  OUT_OF_STOCK: 'Out of Stock',
}

interface StatusBadgeProps {
  status: string
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.trim().toUpperCase()
  const label =
    statusLabels[normalized] ??
    normalized
      .toLowerCase()
      .replaceAll('_', ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())

  return <Badge variant={statusVariants[normalized] ?? 'default'}>{label}</Badge>
}

import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock5,
  SlidersHorizontal,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { Badge, type BadgeVariant } from '@/components/ui/badge'

const statusVariants: Record<string, BadgeVariant> = {
  ACTIVE: 'in-stock',
  COMPLETED: 'in-stock',
  RECEIVED: 'po-received',
  PARTIALLY_RECEIVED: 'po-partial',
  PENDING: 'warning',
  ORDERED: 'po-ordered',
  CANCELLED: 'po-cancelled',
  INACTIVE: 'out-of-stock',
  IN_STOCK: 'in-stock',
  LOW_STOCK: 'low-stock',
  OUT_OF_STOCK: 'out-of-stock',
  OUT: 'default',
  REJECTED: 'out-of-stock',
  DRAFT: 'po-draft',
  RECEIPT: 'in-stock',
  ISSUE: 'default',
  ADJUSTMENT: 'info',
}

const statusIcons: Partial<Record<string, LucideIcon>> = {
  ACTIVE: CircleCheck,
  RECEIVED: CircleCheck,
  IN_STOCK: CircleCheck,
  OUT: ArrowUpRight,
  PARTIALLY_RECEIVED: CircleDashed,
  DRAFT: CircleDashed,
  LOW_STOCK: TriangleAlert,
  CANCELLED: CircleX,
  INACTIVE: CircleX,
  OUT_OF_STOCK: CircleX,
  ORDERED: Clock5,
  RECEIPT: ArrowDownLeft,
  ISSUE: ArrowUpRight,
  ADJUSTMENT: SlidersHorizontal,
}

const statusLabels: Record<string, string> = {
  IN_STOCK: 'In Stock',
  OUT: 'Out',
  LOW_STOCK: 'Low Stock',
  OUT_OF_STOCK: 'Out of Stock',
  PARTIALLY_RECEIVED: 'Partially Received',
  RECEIPT: 'Receipt',
  ISSUE: 'Issue',
  ADJUSTMENT: 'Adjustment',
}

interface StatusBadgeProps {
  status: string
  showDot?: boolean
}

export function StatusBadge({ status, showDot = false }: StatusBadgeProps) {
  const normalized = status.trim().toUpperCase()
  const label =
    statusLabels[normalized] ??
    normalized
      .toLowerCase()
      .replaceAll('_', ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())

  const StatusIcon = statusIcons[normalized]

  return (
    <Badge
      variant={statusVariants[normalized] ?? 'default'}
      className="whitespace-nowrap"
    >
      {StatusIcon && (
        <StatusIcon
          aria-hidden="true"
          className="mr-1 size-3 shrink-0"
        />
      )}
      {showDot && (
        <span
          aria-hidden="true"
          className="mr-1 size-1.5 shrink-0 rounded-full bg-current"
        />
      )}
      {label}
    </Badge>
  )
}

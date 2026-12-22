import { Shield, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AuthRole } from '@/features/auth/types'

type RoleValue = AuthRole | 'ADMIN' | 'STOREKEEPER'

interface RoleBadgeProps {
  role: RoleValue | null | undefined
  className?: string
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  if (!role) return null
  const isAdmin = role.toLowerCase() === 'admin'
  const Icon = isAdmin ? Shield : UserRound

  return (
    <span
      className={cn(
        'inline-flex min-h-5 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[0.6875rem] font-semibold leading-4 tracking-[0.02em]',
        isAdmin
          ? 'border-po-ordered-border bg-po-ordered-bg text-po-ordered'
          : 'border-border-strong bg-surface-subtle text-secondary',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3 shrink-0" />
      <span>{isAdmin ? 'Admin' : 'Storekeeper'}</span>
    </span>
  )
}

import { useState } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/lib/apiClient'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import type { User } from '../types'
import { useUpdateUser } from '../hooks'
import { UserDialog } from './UserDialog'

function detailMessage(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

interface UserRowActionsProps {
  user: User
}

export function UserRowActions({ user }: UserRowActionsProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)
  const updateUser = useUpdateUser(user.id)
  const nextActiveState = !user.is_active
  const action = nextActiveState ? 'Activate' : 'Deactivate'

  async function confirmStatusChange() {
    if (updateUser.isPending) return
    try {
      await updateUser.mutateAsync({ is_active: nextActiveState })
      setStatusOpen(false)
      toast.success(
        `${user.full_name} ${nextActiveState ? 'activated' : 'deactivated'}.`,
      )
    } catch (error) {
      if (error instanceof ApiError) {
        toast.error(
          detailMessage(error.details.detail) ??
            detailMessage(error.details.is_active) ??
            error.message,
        )
      } else {
        toast.error(`Could not ${action.toLowerCase()} ${user.full_name}.`)
      }
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label={`Edit ${user.full_name}`}
        onClick={() => setEditOpen(true)}
        className="inline-flex min-h-8 items-center justify-center rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Edit
      </button>
      <button
        type="button"
        aria-label={`${action} ${user.full_name}`}
        onClick={() => setStatusOpen(true)}
        className={`inline-flex min-h-8 items-center justify-center rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
          nextActiveState
            ? 'border-in-stock-border bg-in-stock-bg text-in-stock hover:bg-in-stock-hover'
            : 'border-out-of-stock-border bg-out-of-stock-bg text-out-of-stock hover:bg-out-of-stock-hover'
        }`}
      >
        {action}
      </button>
      <UserDialog open={editOpen} onOpenChange={setEditOpen} user={user} />
      <ConfirmDialog
        open={statusOpen}
        onOpenChange={setStatusOpen}
        onConfirm={() => void confirmStatusChange()}
        title={`${action} ${user.full_name}?`}
        description={`This will ${action.toLowerCase()} this user account.`}
        confirmLabel={action}
        destructive={!nextActiveState}
        confirmDisabled={updateUser.isPending}
      />
    </div>
  )
}

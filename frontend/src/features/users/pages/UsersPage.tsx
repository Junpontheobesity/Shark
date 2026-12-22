import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { RoleBadge } from '@/components/shared/RoleBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import type { User } from '../types'
import { useUsers } from '../hooks'
import { UserDialog } from '../components/UserDialog'
import { UserRowActions } from '../components/UserRowActions'

export function UsersPage() {
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = 20
  const users = useUsers({ page, page_size: pageSize })
  const [createOpen, setCreateOpen] = useState(false)

  const columns: readonly DataTableColumn<User>[] = [
    {
      id: 'username',
      header: 'Username',
      cell: (user) => (
        <span className="font-mono text-xs font-medium text-foreground">
          {user.username}
        </span>
      ),
    },
    {
      id: 'full_name',
      header: 'Full name',
      cell: (user) => (
        <span className="font-medium text-foreground">{user.full_name}</span>
      ),
    },
    {
      id: 'email',
      header: 'Email',
      cell: (user) => (
        <span className="text-secondary">{user.email || '-'}</span>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      cell: (user) => <RoleBadge role={user.role} />,
    },
    {
      id: 'is_active',
      header: 'Status',
      cell: (user) => (
        <StatusBadge status={user.is_active ? 'ACTIVE' : 'INACTIVE'} />
      ),
    },
    ...(role === 'admin'
      ? [
          {
            id: 'actions',
            header: 'Actions',
            cell: (user: User) => <UserRowActions user={user} />,
          },
        ]
      : []),
  ]

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Users
          </h1>
          <p className="mt-0.5 text-sm text-secondary">
            Admin and storekeeper accounts with role-based permissions
          </p>
        </div>
        {role === 'admin' && (
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus aria-hidden="true" className="size-4" />
            New user
          </Button>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={users.data?.results ?? []}
        getRowId={(user) => user.id}
        page={page}
        pageSize={pageSize}
        total={users.data?.count ?? 0}
        sort={null}
        onPageChange={(nextPage) => {
          const next = new URLSearchParams(searchParams)
          next.set('page', String(nextPage))
          setSearchParams(next)
        }}
        onSortChange={() => undefined}
        isLoading={users.isLoading}
        onRetry={() => void users.refetch()}
        error={users.error ? 'Users could not be loaded.' : undefined}
        emptyMessage="No users found."
      />
      {role === 'admin' && (
        <UserDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          user={null}
        />
      )}
    </section>
  )
}

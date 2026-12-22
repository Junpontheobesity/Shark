import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { InputField } from '@/components/shared/FormField'
import { PageHeader } from '@/components/shared/PageHeader'
import { RoleBadge } from '@/components/shared/RoleBadge'
import { Spinner } from '@/components/shared/Spinner'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/apiClient'
import { changePassword } from '../api'
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '../schemas'
import { useAuth } from '../useAuth'

function detailMessage(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

export function ProfilePage() {
  const { user, role } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      old_password: '',
      new_password: '',
      confirm_password: '',
    },
  })

  async function onSubmit(values: ChangePasswordFormValues) {
    setFormError(null)
    try {
      await changePassword({
        old_password: values.old_password,
        new_password: values.new_password,
      })
      reset()
      toast.success('Password changed.')
    } catch (error) {
      if (error instanceof ApiError) {
        const oldPasswordError = detailMessage(error.details.old_password)
        const newPasswordError = detailMessage(error.details.new_password)
        const detail = detailMessage(error.details.detail)
        if (oldPasswordError) {
          setError('old_password', { type: 'server', message: oldPasswordError })
        }
        if (newPasswordError) {
          setError('new_password', { type: 'server', message: newPasswordError })
        }
        if (detail) {
          setFormError(detail)
        } else if (!oldPasswordError && !newPasswordError) {
          setFormError(error.message)
        }
      } else {
        setFormError('Unable to change password. Please try again.')
      }
    }
  }

  return (
    <section className="min-w-0 space-y-4">
      <PageHeader
        title="Profile"
        description="Account details and password"
      />

      <div className="max-w-xl rounded-lg border border-border bg-surface p-5">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          Account details
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs font-medium text-muted">Full name</dt>
            <dd className="mt-1 break-words text-sm font-medium text-foreground">
              {user?.full_name || '-'}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-muted">Username</dt>
            <dd className="mt-1 break-words font-mono text-sm text-foreground">
              {user?.username || '-'}
            </dd>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-xs font-medium text-muted">Email</dt>
            <dd className="mt-1 break-words text-sm text-secondary">
              {user?.email || '-'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted">Role</dt>
            <dd className="mt-1.5">
              <RoleBadge role={role} />
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted">Status</dt>
            <dd className="mt-1.5">
              <StatusBadge
                status={user?.is_active === false ? 'INACTIVE' : 'ACTIVE'}
              />
            </dd>
          </div>
        </dl>
      </div>

      <div className="max-w-xl rounded-lg border border-border bg-surface p-5">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          Change password
        </h2>
        <form
          className="mt-4 space-y-4"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
        >
          {formError && (
            <div
              role="alert"
              className="break-words rounded-md border border-out-of-stock-border bg-out-of-stock-bg px-3 py-2.5 text-sm text-out-of-stock"
            >
              {formError}
            </div>
          )}

          <InputField
            control={control}
            name="old_password"
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
            disabled={isSubmitting}
          />
          <InputField
            control={control}
            name="new_password"
            label="New password"
            type="password"
            autoComplete="new-password"
            description="Use at least 10 characters and avoid common passwords."
            required
            disabled={isSubmitting}
          />
          <InputField
            control={control}
            name="confirm_password"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            required
            disabled={isSubmitting}
          />

          <div className="flex justify-end border-t border-border pt-3">
            <Button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting || undefined}
            >
              {isSubmitting ? (
                <>
                  <Spinner decorative className="size-4 text-white" />
                  <span>Updating...</span>
                </>
              ) : (
                'Change password'
              )}
            </Button>
          </div>
        </form>
      </div>
    </section>
  )
}

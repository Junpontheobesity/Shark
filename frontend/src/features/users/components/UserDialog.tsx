import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '@/lib/apiClient'
import type { User } from '../types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { InputField, SelectField } from '@/components/shared/FormField'
import { Spinner } from '@/components/shared/Spinner'
import { useCreateUser, useUpdateUser } from '../hooks'
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserFormValues,
  type UpdateUserFormValues,
} from '../schemas'

interface UserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user?: User | null
}

function detailMessage(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

export function UserDialog({
  open,
  onOpenChange,
  user,
}: UserDialogProps) {
  const isEdit = Boolean(user)
  const createUser = useCreateUser()
  const updateUser = useUpdateUser(user?.id ?? 0)
  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      username: '',
      full_name: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'STOREKEEPER',
      is_active: true,
    },
  })
  const updateForm = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      full_name: '',
      email: '',
      role: 'STOREKEEPER',
    },
  })
  const isActive = useWatch({
    control: createForm.control,
    name: 'is_active',
  })

  useEffect(() => {
    if (!open) return
    if (user) {
      updateForm.reset({
        full_name: user.full_name,
        email: user.email ?? '',
        role: user.role,
      })
    } else {
      createForm.reset({
        username: '',
        full_name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'STOREKEEPER',
        is_active: true,
      })
    }
  }, [createForm, open, updateForm, user])

  async function submitCreate(values: CreateUserFormValues) {
    if (createUser.isPending) return
    try {
      await createUser.mutateAsync({
        username: values.username.trim(),
        full_name: values.full_name.trim(),
        email: values.email?.trim() || null,
        password: values.password,
        role: values.role,
        is_active: values.is_active,
      })
      toast.success('User created.')
      onOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError) {
        let mapped = false
        let unmapped = false
        for (const [field, messages] of Object.entries(error.details)) {
          if (
            field === 'username' ||
            field === 'full_name' ||
            field === 'email' ||
            field === 'password' ||
            field === 'role'
          ) {
            mapped = true
            createForm.setError(field as keyof CreateUserFormValues, {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
          } else if (field !== 'detail') {
            unmapped = true
          }
        }
        const detail = detailMessage(error.details.detail)
        if (detail) {
          toast.error(detail)
        } else if (unmapped || !mapped) {
          toast.error(error.message)
        }
      } else {
        toast.error('The user could not be created.')
      }
    }
  }

  async function submitUpdate(values: UpdateUserFormValues) {
    if (!user || updateUser.isPending) return
    try {
      await updateUser.mutateAsync({
        full_name: values.full_name.trim(),
        email: values.email?.trim() || null,
        role: values.role,
      })
      toast.success('User updated.')
      onOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError) {
        let mapped = false
        let unmapped = false
        for (const [field, messages] of Object.entries(error.details)) {
          if (
            field === 'full_name' ||
            field === 'email' ||
            field === 'role'
          ) {
            mapped = true
            updateForm.setError(field as keyof UpdateUserFormValues, {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
          } else if (field !== 'detail') {
            unmapped = true
          }
        }
        const detail = detailMessage(error.details.detail)
        if (detail) {
          toast.error(detail)
        } else if (unmapped || !mapped) {
          toast.error(error.message)
        }
      } else {
        toast.error('The user could not be updated.')
      }
    }
  }

  const pending = isEdit ? updateUser.isPending : createUser.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit user' : 'Create user'}</DialogTitle>
        </DialogHeader>
        {isEdit && user ? (
          <form
            noValidate
            className="space-y-4"
            onSubmit={updateForm.handleSubmit(submitUpdate)}
          >
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-foreground">Username</p>
              <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-secondary">
                {user.username}
              </p>
            </div>
            <InputField
              control={updateForm.control}
              name="full_name"
              label="Full name"
              required
              disabled={pending}
            />
            <InputField
              control={updateForm.control}
              name="email"
              label="Email"
              type="email"
              disabled={pending}
            />
            <SelectField
              control={updateForm.control}
              name="role"
              label="Role"
              required
              disabled={pending}
              options={[
                { value: 'ADMIN', label: 'Admin' },
                { value: 'STOREKEEPER', label: 'Storekeeper' },
              ]}
            />
            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-10 rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pending}
                aria-busy={pending || undefined}
                className="h-10 w-40 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
              >
                {pending ? (
                  <span className="inline-flex items-center gap-2" role="status" aria-label="Saving user">
                    <Spinner decorative className="size-4 text-white" />
                    <span>Saving...</span>
                  </span>
                ) : (
                  'Save changes'
                )}
              </button>
            </div>
          </form>
        ) : (
          <form
            noValidate
            className="space-y-4"
            onSubmit={createForm.handleSubmit(submitCreate)}
          >
            <InputField
              control={createForm.control}
              name="username"
              label="Username"
              required
              disabled={pending}
            />
            <InputField
              control={createForm.control}
              name="full_name"
              label="Full name"
              required
              disabled={pending}
            />
            <InputField
              control={createForm.control}
              name="email"
              label="Email"
              type="email"
              disabled={pending}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                control={createForm.control}
                name="password"
                label="Password"
                type="password"
                required
                disabled={pending}
              />
              <InputField
                control={createForm.control}
                name="confirmPassword"
                label="Confirm password"
                type="password"
                required
                disabled={pending}
              />
            </div>
            <SelectField
              control={createForm.control}
              name="role"
              label="Role"
              required
              disabled={pending}
              options={[
                { value: 'ADMIN', label: 'Admin' },
                { value: 'STOREKEEPER', label: 'Storekeeper' },
              ]}
            />
            <label className="flex items-center gap-2 text-sm font-medium text-secondary">
              <input
                type="checkbox"
                checked={isActive ?? true}
                onChange={(event) =>
                  createForm.setValue('is_active', event.currentTarget.checked)
                }
                disabled={pending}
                className="size-4 rounded border-border-strong accent-primary"
              />
              Active
            </label>
            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-10 rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pending}
                aria-busy={pending || undefined}
                className="h-10 w-40 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
              >
                {pending ? (
                  <span className="inline-flex items-center gap-2" role="status" aria-label="Creating user">
                    <Spinner decorative className="size-4 text-white" />
                    <span>Creating...</span>
                  </span>
                ) : (
                  'Create user'
                )}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

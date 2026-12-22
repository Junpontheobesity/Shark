import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '@/lib/apiClient'
import type { Supplier } from '../types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { InputField, TextareaField } from '@/components/shared/FormField'
import { useCreateSupplier, useUpdateSupplier } from '../hooks'
import { supplierSchema, type SupplierFormValues } from '../schemas'
import { CatalogImageField } from '@/components/shared/CatalogImageField'
import { Spinner } from '@/components/shared/Spinner'

interface SupplierDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  supplier?: Supplier | null
}

export function SupplierDialog({
  open,
  onOpenChange,
  supplier,
}: SupplierDialogProps) {
  const isEdit = Boolean(supplier)
  const createSupplier = useCreateSupplier()
  const updateSupplier = useUpdateSupplier(supplier?.id ?? 0)
  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      contact_person: '',
      phone: '',
      email: '',
      address: '',
      is_active: true,
      image: null,
      clear_image: false,
    },
  })
  const image = useWatch({ control: form.control, name: 'image' })
  const clearImage = useWatch({ control: form.control, name: 'clear_image' })
  const isActive = useWatch({ control: form.control, name: 'is_active' })

  useEffect(() => {
    if (open) {
      form.reset({
        name: supplier?.name ?? '',
        contact_person: supplier?.contact_person ?? '',
        phone: supplier?.phone ?? '',
        email: supplier?.email ?? '',
        address: supplier?.address ?? '',
        is_active: supplier?.is_active ?? true,
        image: null,
        clear_image: false,
      })
    }
  }, [form, open, supplier])

  async function submit(values: SupplierFormValues) {
    const input = {
      name: values.name.trim(),
      contact_person: values.contact_person?.trim() || null,
      phone: values.phone?.trim() || null,
      email: values.email?.trim() || null,
      address: values.address?.trim() || null,
      is_active: values.is_active,
    } as {
      name: string
      contact_person: string | null
      phone: string | null
      email: string | null
      address: string | null
      is_active: boolean
      image?: File
      clear_image?: boolean
    }
    if (values.image) input.image = values.image
    if (values.clear_image) input.clear_image = true
    try {
      if (isEdit && supplier) {
        await updateSupplier.mutateAsync(input)
      } else {
        await createSupplier.mutateAsync(input)
      }
      onOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError) {
        let unmapped = false
        for (const [field, messages] of Object.entries(error.details)) {
          if (
            field === 'name' ||
            field === 'contact_person' ||
            field === 'phone' ||
            field === 'email' ||
            field === 'address'
          ) {
            form.setError(field as keyof SupplierFormValues, {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
          } else {
            unmapped = true
          }
        }
        if (unmapped) toast.error(error.message)
      } else {
        toast.error('The supplier could not be saved.')
      }
    }
  }

  const pending = createSupplier.isPending || updateSupplier.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit supplier' : 'Create supplier'}
          </DialogTitle>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={form.handleSubmit(submit)}
        >
          <InputField
            control={form.control}
            name="name"
            label="Name"
            disabled={pending}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              control={form.control}
              name="contact_person"
              label="Contact person"
              disabled={pending}
            />
            <InputField
              control={form.control}
              name="phone"
              label="Phone"
              disabled={pending}
            />
          </div>
          <InputField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            disabled={pending}
          />
          <TextareaField
            control={form.control}
            name="address"
            label="Address"
            disabled={pending}
          />
          <CatalogImageField
            existingUrl={supplier?.has_image ? supplier.image_url : null}
            existingName={supplier?.image_name}
            value={image ?? null}
            clearImage={clearImage ?? false}
            onChange={(image) => form.setValue('image', image)}
            onClear={(clear) => form.setValue('clear_image', clear)}
            disabled={pending}
          />
          <label className="flex items-center gap-2 text-sm font-medium text-secondary">
            <input
              type="checkbox"
              checked={isActive ?? true}
              onChange={(event) =>
                form.setValue('is_active', event.currentTarget.checked)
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
              aria-label={pending ? (isEdit ? 'Saving changes...' : 'Creating supplier...') : (isEdit ? 'Save changes' : 'Create supplier')}
              className="h-10 w-40 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {pending ? (
                <span className="inline-flex items-center gap-2" role="status" aria-label={isEdit ? 'Saving changes...' : 'Creating supplier...'}>
                  <Spinner decorative className="size-4 text-white" />
                  <span>{isEdit ? 'Saving changes...' : 'Creating supplier...'}</span>
                </span>
              ) : (isEdit ? 'Save changes' : 'Create supplier')}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

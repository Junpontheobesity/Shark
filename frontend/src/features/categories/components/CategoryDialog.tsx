import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '@/lib/apiClient'
import type { Category } from '../types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { InputField, TextareaField } from '@/components/shared/FormField'
import { useCreateCategory, useUpdateCategory } from '../hooks'
import { categorySchema, type CategoryFormValues } from '../schemas'
import { CatalogImageField } from '@/components/shared/CatalogImageField'
import { Spinner } from '@/components/shared/Spinner'

interface CategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  category?: Category | null
}

export function CategoryDialog({
  open,
  onOpenChange,
  category,
}: CategoryDialogProps) {
  const isEdit = Boolean(category)
  const createCategory = useCreateCategory()
  const updateCategory = useUpdateCategory(category?.id ?? 0)
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '', image: null, clear_image: false },
  })
  const image = useWatch({ control: form.control, name: 'image' })
  const clearImage = useWatch({ control: form.control, name: 'clear_image' })

  useEffect(() => {
    if (open) {
      form.reset({
        name: category?.name ?? '',
        description: category?.description ?? '',
        image: null,
        clear_image: false,
      })
    }
  }, [category, form, open])

  async function submit(values: CategoryFormValues) {
    const input = {
      name: values.name.trim(),
      description: values.description?.trim() || null,
    } as {
      name: string
      description: string | null
      image?: File
      clear_image?: boolean
    }
    if (values.image) input.image = values.image
    if (values.clear_image) input.clear_image = true
    try {
      if (isEdit && category) {
        await updateCategory.mutateAsync(input)
      } else {
        await createCategory.mutateAsync(input)
      }
      onOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError) {
        let unmapped = false
        for (const [field, messages] of Object.entries(error.details)) {
          if (field === 'name' || field === 'description') {
            form.setError(field, {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
          } else {
            unmapped = true
          }
        }
        if (unmapped) toast.error(error.message)
      } else {
        toast.error('The category could not be saved.')
      }
    }
  }

  const pending = createCategory.isPending || updateCategory.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit category' : 'Create category'}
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
          <TextareaField
            control={form.control}
            name="description"
            label="Description"
            disabled={pending}
          />
          <CatalogImageField
            existingUrl={category?.has_image ? category.image_url : null}
            existingName={category?.image_name}
            value={image ?? null}
            clearImage={clearImage ?? false}
            onChange={(image) => form.setValue('image', image)}
            onClear={(clear) => form.setValue('clear_image', clear)}
            disabled={pending}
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
              aria-label={pending ? (isEdit ? 'Saving changes...' : 'Creating category...') : (isEdit ? 'Save changes' : 'Create category')}
              className="h-10 w-40 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {pending ? (
                <span className="inline-flex items-center gap-2" role="status" aria-label={isEdit ? 'Saving changes...' : 'Creating category...'}>
                  <Spinner decorative className="size-4 text-white" />
                  <span>{isEdit ? 'Saving changes...' : 'Creating category...'}</span>
                </span>
              ) : (isEdit ? 'Save changes' : 'Create category')}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

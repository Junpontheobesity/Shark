import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ErrorState, LoadingState } from '@/components/shared/QueryState'
import {
  InputField,
  NumberField,
  SelectField,
  TextareaField,
} from '@/components/shared/FormField'
import { ApiError } from '@/lib/apiClient'
import { useCategories } from '@/features/categories/hooks'
import {
  useCreateProduct,
  useProduct,
  useUpdateProduct,
} from '../hooks'
import { productSchema, type ProductFormValues } from '../schemas'
import { Spinner } from '@/components/shared/Spinner'
import { CatalogImageField } from '@/components/shared/CatalogImageField'
import { PageHeader } from '@/components/shared/PageHeader'

export function ProductFormPage() {
  const { id } = useParams()
  const productId = id ? Number(id) : null
  const isEdit = productId !== null
  const navigate = useNavigate()
  const categories = useCategories({ page_size: 100 })
  const product = useProduct(productId ?? 0)
  const createProduct = useCreateProduct()
  const updateProduct = useUpdateProduct(productId ?? 0)

  const categoryOptions =
    categories.data?.results.map((category) => ({
      value: String(category.id),
      label: category.name,
    })) ?? []
  const firstCategoryId = categories.data?.results[0]?.id

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: '',
      name: '',
      category: firstCategoryId ? String(firstCategoryId) : '',
      description: '',
      unit_cost: '',
      selling_price: '',
      reorder_level: 0,
      tracks_serial: false,
      is_active: true,
      image: null,
      clear_image: false,
    },
  })
  const image = useWatch({ control: form.control, name: 'image' })
  const clearImage = useWatch({ control: form.control, name: 'clear_image' })
  const tracksSerial = useWatch({ control: form.control, name: 'tracks_serial' })
  const isActive = useWatch({ control: form.control, name: 'is_active' })

  useEffect(() => {
    if (!isEdit || !product.data) return
    form.reset({
      sku: product.data.sku,
      name: product.data.name,
      category: String(product.data.category),
      description: product.data.description ?? '',
      unit_cost: product.data.unit_cost,
      selling_price: product.data.selling_price,
      reorder_level: product.data.reorder_level,
      tracks_serial: product.data.tracks_serial === 1,
      is_active: product.data.is_active,
      image: null,
      clear_image: false,
    })
  }, [form, isEdit, product.data])

  useEffect(() => {
    if (isEdit || form.getValues('category') !== undefined) return
    if (firstCategoryId !== undefined) {
      form.setValue('category', String(firstCategoryId))
    }
  }, [firstCategoryId, form, isEdit])

  async function submit(values: ProductFormValues) {
    const input = {
      sku: values.sku.trim().toUpperCase(),
      name: values.name.trim(),
      category: Number(values.category),
      description: values.description?.trim() || null,
      unit_cost: values.unit_cost,
      selling_price: values.selling_price,
      reorder_level: values.reorder_level,
      tracks_serial: values.tracks_serial ? 1 : 0,
      is_active: values.is_active,
    } as {
      sku: string
      name: string
      category: number
      description: string | null
      unit_cost: string
      selling_price: string
      reorder_level: number
      tracks_serial: number
      is_active: boolean
      image?: File
      clear_image?: boolean
    }
    if (values.image) input.image = values.image
    if (values.clear_image) input.clear_image = true

    try {
      const saved = isEdit
        ? await updateProduct.mutateAsync(input)
        : await createProduct.mutateAsync(input)
      navigate(`/products/${saved.id}`)
    } catch (error) {
      if (error instanceof ApiError) {
        let unmapped = false
        for (const [field, messages] of Object.entries(error.details)) {
          if (field in values) {
            form.setError(field as keyof ProductFormValues, {
              message: Array.isArray(messages) ? messages[0] : messages,
            })
          } else {
            unmapped = true
          }
        }
        if (unmapped) toast.error(error.message)
      } else {
        toast.error('The product could not be saved.')
      }
    }
  }

  if (isEdit && product.isLoading) {
    return (
      <section>
        <LoadingState label="Loading product..." />
      </section>
    )
  }

  if (isEdit && product.error) {
    return (
      <section>
        <ErrorState
          message="The product could not be loaded."
          onRetry={() => void product.refetch()}
        />
      </section>
    )
  }

  return (
    <section className="space-y-4">
      <PageHeader
        title={isEdit ? 'Edit product' : 'Add product'}
        backTo={isEdit && productId ? `/products/${productId}` : '/products'}
        backLabel={isEdit ? 'Back to product' : 'Back to products'}
      />
      <form
        noValidate
        className="max-w-3xl space-y-5 rounded-lg border border-border bg-surface p-5"
        onSubmit={form.handleSubmit(submit)}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            control={form.control}
            name="sku"
            label="SKU"
            disabled={createProduct.isPending || updateProduct.isPending}
          />
          <InputField
            control={form.control}
            name="name"
            label="Name"
            disabled={createProduct.isPending || updateProduct.isPending}
          />
        </div>
        <SelectField
          control={form.control}
          name="category"
          label="Category"
          options={categoryOptions}
          placeholder="Select a category"
          disabled={createProduct.isPending || updateProduct.isPending}
        />
        <TextareaField
          control={form.control}
          name="description"
          label="Description"
          disabled={createProduct.isPending || updateProduct.isPending}
        />
        <CatalogImageField
          existingUrl={product.data?.has_image ? product.data.image_url : null}
          existingName={product.data?.image_name}
          value={image ?? null}
          clearImage={clearImage ?? false}
          onChange={(image) => form.setValue('image', image)}
          onClear={(clear) => form.setValue('clear_image', clear)}
          disabled={createProduct.isPending || updateProduct.isPending}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            control={form.control}
            name="unit_cost"
            label="Unit cost"
            inputMode="decimal"
            disabled={createProduct.isPending || updateProduct.isPending}
          />
          <InputField
            control={form.control}
            name="selling_price"
            label="Selling price"
            inputMode="decimal"
            disabled={createProduct.isPending || updateProduct.isPending}
          />
          <NumberField
            control={form.control}
            name="reorder_level"
            label="Reorder level"
            min={0}
            disabled={createProduct.isPending || updateProduct.isPending}
          />
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-secondary">
            <input
              type="checkbox"
              checked={tracksSerial ?? false}
              onChange={(event) =>
                form.setValue('tracks_serial', event.currentTarget.checked)
              }
              disabled={createProduct.isPending || updateProduct.isPending}
              className="size-4 rounded border-border-strong accent-primary"
            />
            Track serial numbers
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-secondary">
            <input
              type="checkbox"
              checked={isActive ?? true}
              onChange={(event) =>
                form.setValue('is_active', event.currentTarget.checked)
              }
              disabled={createProduct.isPending || updateProduct.isPending}
              className="size-4 rounded border-border-strong accent-primary"
            />
            Active
          </label>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="h-10 rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createProduct.isPending || updateProduct.isPending}
            aria-busy={createProduct.isPending || updateProduct.isPending || undefined}
            aria-label={(createProduct.isPending || updateProduct.isPending) ? (isEdit ? 'Saving changes...' : 'Creating product...') : (isEdit ? 'Save changes' : 'Create product')}
            className="h-10 w-40 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {(createProduct.isPending || updateProduct.isPending) ? (
              <span className="inline-flex items-center gap-2" role="status" aria-label={isEdit ? 'Saving changes...' : 'Creating product...'}>
                <Spinner decorative className="size-4 text-white" />
                <span>{isEdit ? 'Saving changes...' : 'Creating product...'}</span>
              </span>
            ) : (isEdit ? 'Save changes' : 'Create product')}
          </button>
        </div>
      </form>
    </section>
  )
}

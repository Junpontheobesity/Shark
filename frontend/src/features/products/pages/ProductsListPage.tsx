import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { FilterBar } from '@/components/FilterBar'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { StatusBadge } from '@/components/StatusBadge'
import { CatalogImage } from '@/components/CatalogImage'
import { Badge } from '@/components/ui/badge'
import { useUpdateProduct } from '@/features/products/hooks'
import { useAuth } from '@/features/auth/useAuth'
import { useCategories } from '@/features/categories/hooks'
import type { ProductDetail } from '@/types/product'
import { useProducts } from '../hooks'

function parseBoolean(value: string | null): boolean | undefined {
  if (value === 'true') return true
  if (value === 'false') return false
  return undefined
}

function ProductRowActions({ product }: { product: ProductDetail }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const updateProduct = useUpdateProduct(product.id)
  const nextActiveState = !product.is_active
  const action = nextActiveState ? 'Reactivate' : 'Deactivate'

  async function confirmStatusChange() {
    try {
      await updateProduct.mutateAsync({ is_active: nextActiveState })
      setDialogOpen(false)
      toast.success(
        `${product.name} ${nextActiveState ? 'reactivated' : 'deactivated'}.`,
      )
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : `Could not ${action.toLowerCase()} ${product.name}.`,
      )
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        to={`/products/${product.id}/edit`}
        aria-label={`Edit ${product.name}`}
        className="text-sm font-medium text-slate-700 underline-offset-4 hover:underline"
      >
        Edit
      </Link>
      <button
        type="button"
        aria-label={`${action} ${product.name}`}
        onClick={() => setDialogOpen(true)}
        className={`text-sm font-medium underline-offset-4 hover:underline ${
          nextActiveState ? 'text-slate-700' : 'text-red-700'
        }`}
      >
        {action}
      </button>
      <ConfirmDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onConfirm={() => void confirmStatusChange()}
        title={`${action} ${product.name}?`}
        description={`This will ${action.toLowerCase()} this product in the catalog.`}
        confirmLabel={action}
        destructive={!nextActiveState}
        confirmDisabled={updateProduct.isPending}
      />
    </div>
  )
}

export function ProductsListPage() {
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const categoryValue = searchParams.get('category')
  const category = categoryValue ? Number(categoryValue) : undefined
  const lowStock = parseBoolean(searchParams.get('low_stock'))
  const outOfStock = parseBoolean(searchParams.get('out_of_stock'))
  const isActive = parseBoolean(searchParams.get('is_active'))
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = 20

  const products = useProducts({
    search,
    category,
    low_stock: lowStock,
    out_of_stock: outOfStock,
    is_active: isActive,
    page,
    page_size: pageSize,
  })
  const categories = useCategories({ page_size: 100 })
  const categoryOptions =
    categories.data?.results.map((item) => ({
      value: String(item.id),
      label: item.name,
    })) ?? []

  const columns: readonly DataTableColumn<ProductDetail>[] = [
    {
      id: 'sku',
      header: 'SKU',
      cell: (product) => (
        <span className="font-medium text-slate-950">
          {product.sku}
        </span>
      ),
    },
    {
      id: 'name',
      header: 'Product',
      cell: (product) => (
        <div className="flex min-w-48 items-center gap-3">
          <CatalogImage
            imageUrl={product.image_url}
            imageVersion={product.updated_at}
            alt={product.name}
          />
          <Link
            className="font-medium text-slate-950 underline-offset-4 hover:underline"
            to={`/products/${product.id}`}
          >
            {product.name}
          </Link>
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      cell: (product) => product.category_name,
    },
    {
      id: 'selling_price',
      header: 'Selling Price',
      align: 'right',
      cell: (product) => `$${product.selling_price}`,
    },
    {
      id: 'unit_cost',
      header: 'Unit Cost',
      align: 'right',
      cell: (product) => `$${product.unit_cost}`,
    },
    {
      id: 'quantity_on_hand',
      header: 'On Hand',
      align: 'right',
      sortable: false,
      cell: (product) => String(product.quantity_on_hand),
    },
    {
      id: 'stock_status',
      header: 'Stock Status',
      sortable: false,
      cell: (product) => <StatusBadge status={product.stock_status} />,
    },
    {
      id: 'is_active',
      header: 'Status',
      cell: (product) => (
        <StatusBadge status={product.is_active ? 'Active' : 'Inactive'} />
      ),
    },
    ...(role === 'admin'
      ? [
          {
            id: 'actions',
            header: 'Actions',
            cell: (product: ProductDetail) => (
              <ProductRowActions product={product} />
            ),
          },
        ]
      : []),
  ]

  function changePage(nextPage: number) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('page', String(nextPage))
        return next
      },
      { replace: true },
    )
  }

  function removeOutOfStockFilter() {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('out_of_stock')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  const pageTitle =
    outOfStock === true
      ? products.data
        ? `${products.data.count} ${
            products.data.count === 1 ? 'product' : 'products'
          } out of stock`
        : 'Products out of stock'
      : 'Products'

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{pageTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Catalog items and current stock levels
          </p>
        </div>
        {role === 'admin' && (
          <Link
            to="/products/new"
            className="inline-flex h-11 items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Add product
          </Link>
        )}
      </div>

      {outOfStock === true && (
        <button
          type="button"
          aria-label="Remove out of stock filter"
          onClick={removeOutOfStockFilter}
          className="inline-flex w-fit rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Badge variant="destructive" className="gap-1">
            Out of stock
            <X aria-hidden="true" className="size-3" />
          </Badge>
        </button>
      )}

      <FilterBar
        filters={[
          {
            key: 'category',
            label: 'Category',
            options: categoryOptions,
          },
          {
            key: 'low_stock',
            label: 'Stock',
            options: [
              { value: 'true', label: 'Low stock' },
              { value: 'false', label: 'Not low stock' },
            ],
          },
          {
            key: 'is_active',
            label: 'Status',
            options: [
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' },
            ],
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={products.data?.results ?? []}
        getRowId={(product) => product.id}
        page={page}
        pageSize={pageSize}
        total={products.data?.count ?? 0}
        sort={null}
        onPageChange={changePage}
        onSortChange={() => undefined}
        isLoading={products.isLoading}
        onRetry={() => void products.refetch()}
        error={
          products.error
            ? 'Products could not be loaded.'
            : undefined
        }
        emptyMessage={
          outOfStock === true
            ? 'Nothing is out of stock.'
            : 'No products found.'
        }
      />
    </section>
  )
}

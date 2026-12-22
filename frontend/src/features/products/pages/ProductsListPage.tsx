import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { FilterBar } from '@/components/shared/FilterBar'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { CatalogImage } from '@/components/shared/CatalogImage'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useUpdateProduct } from '@/features/products/hooks'
import { useAuth } from '@/features/auth/useAuth'
import { useCategories } from '@/features/categories/hooks'
import type { ProductDetail } from '../types'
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
    <div className="flex flex-wrap items-center gap-1.5">
      <Link
        to={`/products/${product.id}/edit`}
        aria-label={`Edit ${product.name}`}
        className="inline-flex min-h-8 items-center justify-center rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Edit
      </Link>
      <button
        type="button"
        aria-label={`${action} ${product.name}`}
        onClick={() => setDialogOpen(true)}
        className={cn(
          'inline-flex min-h-8 items-center justify-center rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          nextActiveState
            ? 'border-in-stock-border bg-in-stock-bg text-in-stock hover:bg-emerald-100'
            : 'border-out-of-stock-border bg-out-of-stock-bg text-out-of-stock hover:bg-rose-100',
        )}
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
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([])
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
      id: 'name',
      header: 'Product',
      cell: (product) => (
        <div className="flex min-w-60 items-center gap-3">
          <CatalogImage
            imageUrl={product.image_url}
            imageVersion={product.updated_at}
            alt={product.name}
          />
          <div className="min-w-0">
            <Link
              className="block break-words font-medium text-foreground underline-offset-4 hover:underline"
              to={`/products/${product.id}`}
            >
              {product.name}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs tabular-nums text-muted">
                SKU {product.sku}
              </span>
              <StatusBadge status={product.stock_status} />
              {product.tracks_serial === 1 && (
                <Badge variant="info">Serial</Badge>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'quantity_on_hand',
      header: 'On hand',
      align: 'right',
      cell: (product) => (
        <span className="text-base font-semibold tabular-nums text-foreground">
          {product.quantity_on_hand}
        </span>
      ),
    },
    {
      id: 'reorder_level',
      header: 'Reorder',
      align: 'right',
      cell: (product) => (
        <span className="tabular-nums text-secondary">
          {product.reorder_level}
        </span>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      cell: (product) => (
        <span className="text-secondary">{product.category_name}</span>
      ),
    },
    {
      id: 'selling_price',
      header: 'Selling Price',
      align: 'right',
      cell: (product) => (
        <span className="tabular-nums">${product.selling_price}</span>
      ),
    },
    {
      id: 'unit_cost',
      header: 'Unit Cost',
      align: 'right',
      cell: (product) => (
        <span className="tabular-nums text-secondary">${product.unit_cost}</span>
      ),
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
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {pageTitle}
          </h1>
          <p className="mt-0.5 text-sm text-secondary">
            Catalog items, reorder thresholds, and current stock levels
          </p>
        </div>
        {role === 'admin' && (
          <Link
            to="/products/new"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Plus aria-hidden="true" className="size-4" />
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
          <Badge variant="out-of-stock" className="gap-1">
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

      {selectedProductIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-po-ordered-border bg-po-ordered-bg px-3 py-2">
          <p aria-live="polite" className="text-sm font-medium tabular-nums text-foreground">
            {selectedProductIds.length} product
            {selectedProductIds.length === 1 ? '' : 's'} selected
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedProductIds([])}
            aria-label="Clear selection"
          >
            Clear selection
          </Button>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={products.data?.results ?? []}
        getRowId={(product) => product.id}
        getRowSelectionLabel={(product) => `Select ${product.name}`}
        selectedRowIds={selectedProductIds}
        onSelectedRowIdsChange={(ids) =>
          setSelectedProductIds(ids.filter((id): id is number => typeof id === 'number'))
        }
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

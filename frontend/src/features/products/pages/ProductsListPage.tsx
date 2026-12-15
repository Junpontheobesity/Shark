import { Link, useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { FilterBar } from '@/components/FilterBar'
import { StatusBadge } from '@/components/StatusBadge'
import { useAuth } from '@/features/auth/useAuth'
import { useCategories } from '@/features/categories/hooks'
import { useProducts } from '../hooks'
import type { ProductDetail } from '@/types/product'

function parseBoolean(value: string | null): boolean | undefined {
  if (value === 'true') return true
  if (value === 'false') return false
  return undefined
}

export function ProductsListPage() {
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const categoryValue = searchParams.get('category')
  const category = categoryValue ? Number(categoryValue) : undefined
  const lowStock = parseBoolean(searchParams.get('low_stock'))
  const isActive = parseBoolean(searchParams.get('is_active'))
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = 20

  const products = useProducts({
    search,
    category,
    low_stock: lowStock,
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
        <Link
          className="font-medium text-slate-950 underline-offset-4 hover:underline"
          to={`/products/${product.id}`}
        >
          {product.sku}
        </Link>
      ),
    },
    { id: 'name', header: 'Name', cell: (product) => product.name },
    {
      id: 'category',
      header: 'Category',
      cell: (product) => String(product.category),
    },
    {
      id: 'unit_cost',
      header: 'Unit cost',
      cell: (product) => product.unit_cost,
    },
    {
      id: 'quantity_on_hand',
      header: 'On hand',
      sortable: false,
      cell: (product) => String(product.quantity_on_hand),
    },
    {
      id: 'is_active',
      header: 'Status',
      cell: (product) => (
        <StatusBadge status={product.is_active ? 'Active' : 'Inactive'} />
      ),
    },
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

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Products</h1>
          <p className="mt-1 text-sm text-slate-600">
            Catalog items and current stock levels
          </p>
        </div>
        {role === 'admin' && (
          <Link
            to="/products/new"
            className="inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Add product
          </Link>
        )}
      </div>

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
        error={
          products.error
            ? 'Products could not be loaded.'
            : undefined
        }
        emptyMessage="No products found."
      />
    </section>
  )
}

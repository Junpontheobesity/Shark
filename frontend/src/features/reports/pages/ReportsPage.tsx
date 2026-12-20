import { useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { useCategories } from '@/features/categories/hooks'
import {
  useLowStockReport,
  useStockOnHandReport,
} from '../hooks'
import type { LowStockRow, StockOnHandRow } from '../types'

function positivePage(value: string | null): number {
  const page = Number(value ?? '1')
  return Number.isInteger(page) && page > 0 ? page : 1
}

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const pageSize = 20
  const stockPage = positivePage(searchParams.get('stock_page'))
  const lowStockPage = positivePage(searchParams.get('low_stock_page'))
  const categoryValue = searchParams.get('category')
  const categoryId =
    categoryValue && /^\d+$/.test(categoryValue)
      ? Number(categoryValue)
      : undefined

  const categories = useCategories({ page_size: 100 })
  const stockOnHand = useStockOnHandReport({
    page: stockPage,
    pageSize,
    categoryId,
  })
  const lowStock = useLowStockReport({
    page: lowStockPage,
    pageSize,
    categoryId,
  })

  function changeCategory(value: string) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set('category', value)
        else next.delete('category')
        next.set('stock_page', '1')
        next.set('low_stock_page', '1')
        return next
      },
      { replace: true },
    )
  }

  function changeStockPage(page: number) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('stock_page', String(page))
        return next
      },
      { replace: true },
    )
  }

  function changeLowStockPage(page: number) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('low_stock_page', String(page))
        return next
      },
      { replace: true },
    )
  }

  const stockColumns: readonly DataTableColumn<StockOnHandRow>[] = [
    { id: 'sku', header: 'SKU', cell: (row) => row.sku },
    { id: 'name', header: 'Product', cell: (row) => row.name },
    {
      id: 'category',
      header: 'Category',
      cell: (row) => row.category_name,
    },
    {
      id: 'on_hand',
      header: 'On hand',
      align: 'right',
      cell: (row) => String(row.quantity_on_hand),
    },
    {
      id: 'unit_cost',
      header: 'Unit cost',
      align: 'right',
      cell: (row) => `$${row.unit_cost}`,
    },
    {
      id: 'stock_value',
      header: 'Stock value',
      align: 'right',
      cell: (row) => `$${row.stock_value}`,
    },
    {
      id: 'reorder_level',
      header: 'Reorder level',
      align: 'right',
      cell: (row) => String(row.reorder_level),
    },
  ]

  const lowStockColumns: readonly DataTableColumn<LowStockRow>[] = [
    { id: 'sku', header: 'SKU', cell: (row) => row.sku },
    { id: 'name', header: 'Product', cell: (row) => row.name },
    {
      id: 'category',
      header: 'Category',
      cell: (row) => row.category_name,
    },
    {
      id: 'on_hand',
      header: 'On hand',
      align: 'right',
      cell: (row) => String(row.quantity_on_hand),
    },
    {
      id: 'reorder_level',
      header: 'Reorder level',
      align: 'right',
      cell: (row) => String(row.reorder_level),
    },
    {
      id: 'shortfall',
      header: 'Shortfall',
      align: 'right',
      cell: (row) => String(row.shortfall),
    },
    {
      id: 'on_order',
      header: 'On order',
      align: 'right',
      cell: (row) => String(row.on_order),
    },
  ]

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inventory reports and current stock levels
        </p>
      </div>

      <div className="min-w-44 max-w-72 space-y-1">
        <label className="text-sm font-medium" htmlFor="report-category">
          Category
        </label>
        <select
          id="report-category"
          aria-label="Category"
          className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
          value={categoryId ? String(categoryId) : ''}
          disabled={categories.isLoading}
          onChange={(event) => changeCategory(event.currentTarget.value)}
        >
          <option value="">All categories</option>
          {categories.data?.results.map((category) => (
            <option key={category.id} value={String(category.id)}>
              {category.name}
            </option>
          ))}
        </select>
        {categories.isError && (
          <p role="alert" className="text-sm text-red-700">
            Categories could not be loaded.
          </p>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Stock on hand</h2>
        <DataTable
          columns={stockColumns}
          rows={stockOnHand.data?.results ?? []}
          getRowId={(row) => row.product_id}
          page={stockPage}
          pageSize={pageSize}
          total={stockOnHand.data?.count ?? 0}
          sort={null}
          onPageChange={changeStockPage}
          onSortChange={() => undefined}
          isLoading={stockOnHand.isLoading}
          onRetry={() => void stockOnHand.refetch()}
          error={
            stockOnHand.error
              ? 'Stock-on-hand report could not be loaded.'
              : undefined
          }
          emptyMessage="No stock-on-hand rows found."
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Low stock</h2>
        <DataTable
          columns={lowStockColumns}
          rows={lowStock.data?.results ?? []}
          getRowId={(row) => row.product_id}
          page={lowStockPage}
          pageSize={pageSize}
          total={lowStock.data?.count ?? 0}
          sort={null}
          onPageChange={changeLowStockPage}
          onSortChange={() => undefined}
          isLoading={lowStock.isLoading}
          onRetry={() => void lowStock.refetch()}
          error={
            lowStock.error
              ? 'Low-stock report could not be loaded.'
              : undefined
          }
          emptyMessage="No low-stock rows found."
        />
      </div>
    </section>
  )
}

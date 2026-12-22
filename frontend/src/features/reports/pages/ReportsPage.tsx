import { Download, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { Spinner } from '@/components/shared/Spinner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useCategories } from '@/features/categories/hooks'
import { ApiError } from '@/lib/apiClient'
import { exportLowStockCsv, exportStockOnHandCsv } from '../api'
import {
  useLowStockReport,
  useStockOnHandReport,
} from '../hooks'
import type { LowStockRow, StockOnHandRow } from '../types'
import { formatCurrency } from '@/lib/formatters'

function positivePage(value: string | null): number {
  const page = Number(value ?? '1')
  return Number.isInteger(page) && page > 0 ? page : 1
}

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [exportingStock, setExportingStock] = useState(false)
  const [exportingLowStock, setExportingLowStock] = useState(false)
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
    {
      id: 'product',
      header: 'Product / SKU',
      cell: (row) => (
        <div className="min-w-40">
          <div className="font-medium text-foreground">{row.name}</div>
          <div className="mt-0.5 font-mono text-xs tabular-nums text-muted">
            {row.sku}
          </div>
        </div>
      ),
    },
    {
      id: 'on_hand',
      header: 'On hand',
      align: 'right',
      cell: (row) => (
        <span className="font-semibold tabular-nums text-foreground">
          {row.quantity_on_hand}
        </span>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      cell: (row) => (
        <span className="text-secondary">{row.category_name}</span>
      ),
    },
    {
      id: 'unit_cost',
      header: 'Unit cost',
      align: 'right',
      cell: (row) => (
        <span className="tabular-nums text-secondary">
          {formatCurrency(row.unit_cost)}
        </span>
      ),
    },
    {
      id: 'stock_value',
      header: 'Stock value',
      align: 'right',
      cell: (row) => (
        <span className="font-medium tabular-nums text-foreground">
          {formatCurrency(row.stock_value)}
        </span>
      ),
    },
    {
      id: 'reorder_level',
      header: 'Reorder level',
      align: 'right',
      cell: (row) => (
        <span className="tabular-nums text-secondary">
          {row.reorder_level}
        </span>
      ),
    },
  ]

  const lowStockColumns: readonly DataTableColumn<LowStockRow>[] = [
    {
      id: 'product',
      header: 'Product / SKU',
      cell: (row) => (
        <div className="min-w-40">
          <div className="font-medium text-foreground">{row.name}</div>
          <div className="mt-0.5 font-mono text-xs tabular-nums text-muted">
            {row.sku}
          </div>
        </div>
      ),
    },
    {
      id: 'on_hand',
      header: 'On hand',
      align: 'right',
      cell: (row) => (
        <span className="font-semibold tabular-nums text-foreground">
          {row.quantity_on_hand}
        </span>
      ),
    },
    {
      id: 'reorder_level',
      header: 'Reorder level',
      align: 'right',
      cell: (row) => (
        <span className="tabular-nums text-secondary">
          {row.reorder_level}
        </span>
      ),
    },
    {
      id: 'shortfall',
      header: 'Shortfall',
      align: 'right',
      cell: (row) => (
        <span className="font-semibold tabular-nums text-out-of-stock">
          {row.shortfall}
        </span>
      ),
    },
    {
      id: 'on_order',
      header: 'On order',
      align: 'right',
      cell: (row) => (
        <span className="tabular-nums text-foreground">{row.on_order}</span>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      cell: (row) => (
        <span className="text-secondary">{row.category_name}</span>
      ),
    },
  ]

  async function handleExportStock() {
    if (exportingStock) return
    setExportingStock(true)
    try {
      await exportStockOnHandCsv(categoryId)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Report CSV could not be exported.',
      )
    } finally {
      setExportingStock(false)
    }
  }

  async function handleExportLowStock() {
    if (exportingLowStock) return
    setExportingLowStock(true)
    try {
      await exportLowStockCsv(categoryId)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Report CSV could not be exported.',
      )
    } finally {
      setExportingLowStock(false)
    }
  }

  const lowStockCount = lowStock.data?.count ?? 0

  return (
    <section className="min-w-0 space-y-4">
      <PageHeader
        title="Reports"
        description="Inventory snapshots, stock valuation at cost, and reorder alerts"
      />

      {!lowStock.isLoading && !lowStock.error && lowStockCount > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-low-stock-border border-l-[3px] border-l-low-stock bg-low-stock-bg/70 px-3.5 py-2 text-sm text-low-stock"
        >
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
          <span className="font-medium tabular-nums">
            {lowStockCount} {lowStockCount === 1 ? 'product is' : 'products are'} currently at or below reorder level
            {categoryId ? ' in the selected category' : ''}.
          </span>
        </div>
      )}

      <div className="rounded-lg border border-border bg-surface p-3 print:border-0 print:p-0">
        <div className="w-full min-w-0 max-w-72 space-y-1">
          <label
            className="text-xs font-medium text-secondary"
            htmlFor="report-category"
          >
            Category
          </label>
          <select
            id="report-category"
            aria-label="Category"
            className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15"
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
            <p role="alert" className="text-xs font-medium text-destructive">
              Categories could not be loaded.
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Stock on hand
            </h2>
            {stockOnHand.data && (
              <Badge variant="outline" className="tabular-nums">
                {stockOnHand.data.count} rows
              </Badge>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            aria-label="Export stock on hand CSV"
            aria-busy={exportingStock || undefined}
            disabled={exportingStock}
            onClick={() => void handleExportStock()}
          >
            {exportingStock ? (
              <>
                <Spinner decorative className="size-3.5" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download aria-hidden="true" className="size-3.5" />
                <span>Export CSV</span>
              </>
            )}
          </Button>
        </div>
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

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Low stock
            </h2>
            {lowStock.data && (
              <Badge
                variant={lowStock.data.count > 0 ? 'low-stock' : 'in-stock'}
                className="tabular-nums"
              >
                {lowStock.data.count} rows
              </Badge>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            aria-label="Export low stock CSV"
            aria-busy={exportingLowStock || undefined}
            disabled={exportingLowStock}
            onClick={() => void handleExportLowStock()}
          >
            {exportingLowStock ? (
              <>
                <Spinner decorative className="size-3.5" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download aria-hidden="true" className="size-3.5" />
                <span>Export CSV</span>
              </>
            )}
          </Button>
        </div>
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

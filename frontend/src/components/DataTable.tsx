import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { SkeletonLines } from '@/components/ui/xevrion-loader-set'

export interface DataTableColumn<T> {
  id: string
  header: ReactNode
  sortLabel?: string
  sortable?: boolean
  cell: (row: T) => ReactNode
}

export interface DataTableSort {
  id: string
  desc: boolean
}

interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[]
  rows: readonly T[]
  getRowId: (row: T) => string | number
  page: number
  pageSize: number
  total: number
  sort: DataTableSort | null
  onPageChange: (page: number) => void
  onSortChange: (sort: DataTableSort) => void
  isLoading?: boolean
  error?: ReactNode
  emptyMessage?: string
  onRetry?: () => void
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  page,
  pageSize,
  total,
  sort,
  onPageChange,
  onSortChange,
  isLoading = false,
  error,
  emptyMessage = 'No results found.',
  onRetry,
}: DataTableProps<T>) {
  const pageCount = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)))
  const busy = isLoading
  const failed =
    !isLoading && error !== undefined && error !== null && error !== false

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <Table aria-busy={busy} aria-label="Data results">
          <TableHeader>
            <TableRow>
              {columns.map((column) => {
                const active = sort?.id === column.id
                const direction = active
                  ? sort.desc
                    ? 'descending'
                    : 'ascending'
                  : 'none'
                return (
                  <TableHead
                    key={column.id}
                    aria-sort={column.sortable ? direction : undefined}
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        className="inline-flex min-h-11 items-center gap-2 font-medium text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                        aria-label={`Sort by ${column.sortLabel ?? column.id}`}
                        onClick={() =>
                          onSortChange({
                            id: column.id,
                            desc: active ? !sort.desc : false,
                          })
                        }
                      >
                        {column.header}
                        {active ? (
                          sort.desc ? (
                            <ArrowDown className="size-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowUp className="size-3.5" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown
                            className="size-3.5"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </TableHead>
                )
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={Math.max(columns.length, 1)}
                  className="py-6"
                  role="status"
                  aria-label="Loading results"
                  aria-busy="true"
                >
                  <SkeletonLines
                    label="Loading results"
                    title="Loading results"
                    detail=""
                    className="mx-auto w-32"
                    decorative
                  />
                </TableCell>
              </TableRow>
            ) : failed ? (
              <TableRow>
                <TableCell colSpan={Math.max(columns.length, 1)}>
                  <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-red-700">
                    <span>{error}</span>
                    {onRetry && (
                      <Button variant="outline" size="sm" onClick={onRetry}>
                        Try again
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={Math.max(columns.length, 1)}
                  className="py-10 text-center text-slate-600"
                  role="status"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={getRowId(row)}>
                  {columns.map((column) => (
                    <TableCell key={column.id}>{column.cell(row)}</TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-3 text-sm text-slate-600">
        <p>
          Page {page} of {pageCount}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-label="Previous page"
            disabled={page <= 1 || isLoading}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Next page"
            disabled={page >= pageCount || isLoading}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}

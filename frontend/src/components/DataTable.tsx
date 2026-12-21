import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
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
  align?: 'left' | 'right'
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
  getRowSelectionLabel?: (row: T) => string
  selectedRowIds?: readonly (string | number)[]
  onSelectedRowIdsChange?: (rowIds: (string | number)[]) => void
  isRowSelectable?: (row: T) => boolean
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
  getRowSelectionLabel,
  selectedRowIds,
  onSelectedRowIdsChange,
  isRowSelectable = () => true,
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
  const safePageSize = Math.max(pageSize, 1)
  const pageCount = Math.max(1, Math.ceil(total / safePageSize))
  const visibleStart =
    rows.length > 0 && page >= 1 ? (page - 1) * safePageSize + 1 : 0
  const visibleEnd =
    visibleStart > 0 ? Math.min(visibleStart + rows.length - 1, total) : 0
  const resultSummary =
    total === 0
      ? 'Showing 0 results'
      : visibleStart > 0
        ? `Showing ${visibleStart}-${visibleEnd} of ${total} results`
        : `Showing 0 of ${total} results`
  const busy = isLoading
  const failed =
    !isLoading && error !== undefined && error !== null && error !== false
  const selectionEnabled =
    selectedRowIds !== undefined && onSelectedRowIdsChange !== undefined
  const selectedSet = new Set(selectedRowIds ?? [])
  const selectableRows = rows.filter(isRowSelectable)
  const selectableIds = selectableRows.map(getRowId)
  const selectedSelectableCount = selectableIds.filter((id) =>
    selectedSet.has(id),
  ).length
  const allSelectableSelected =
    selectableIds.length > 0 &&
    selectedSelectableCount === selectableIds.length
  const selectionIndeterminate =
    selectedSelectableCount > 0 &&
    selectedSelectableCount < selectableIds.length

  function changeRowSelection(row: T, selected: boolean) {
    if (selectedRowIds === undefined || onSelectedRowIdsChange === undefined) {
      return
    }
    const rowId = getRowId(row)
    const next = new Set(selectedRowIds)
    if (selected) {
      next.add(rowId)
    } else {
      next.delete(rowId)
    }
    onSelectedRowIdsChange(Array.from(next))
  }

  function changeSelectAll(selected: boolean) {
    if (selectedRowIds === undefined || onSelectedRowIdsChange === undefined) {
      return
    }
    const next = new Set(selectedRowIds)
    for (const rowId of selectableIds) {
      if (selected) {
        next.add(rowId)
      } else {
        next.delete(rowId)
      }
    }
    onSelectedRowIdsChange(Array.from(next))
  }

  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto rounded-lg border border-border bg-surface md:max-h-[70vh] md:overflow-auto">
        <Table aria-busy={busy} aria-label="Data results">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {selectionEnabled && (
                <TableHead
                  className="w-11 md:sticky md:top-0 md:z-10 md:bg-surface-subtle/95 md:backdrop-blur-xs"
                >
                  <label className="inline-flex min-h-11 min-w-11 items-center justify-center">
                    <input
                      type="checkbox"
                      aria-label="Select all rows"
                      checked={allSelectableSelected}
                      ref={(element) => {
                        if (element) {
                          element.indeterminate = selectionIndeterminate
                        }
                      }}
                      disabled={isLoading || selectableIds.length === 0}
                      onChange={(event) =>
                        changeSelectAll(event.currentTarget.checked)
                      }
                      className="size-4 cursor-pointer rounded border-border-strong accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed"
                    />
                  </label>
                </TableHead>
              )}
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
                    className={cn(
                      'md:sticky md:top-0 md:z-10 md:bg-surface-subtle/95 md:backdrop-blur-xs',
                      column.align === 'right' && 'text-right',
                    )}
                    aria-sort={column.sortable ? direction : undefined}
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        className={cn(
                          'inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.04em] text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                          column.align === 'right' &&
                            'w-full justify-end text-right',
                        )}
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
                  colSpan={Math.max(columns.length + (selectionEnabled ? 1 : 0), 1)}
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
                <TableCell
                  colSpan={Math.max(
                    columns.length + (selectionEnabled ? 1 : 0),
                    1,
                  )}
                >
                  <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-destructive">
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
                  colSpan={Math.max(
                    columns.length + (selectionEnabled ? 1 : 0),
                    1,
                  )}
                  className="py-10 text-center text-muted"
                  role="status"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={getRowId(row)}>
                  {selectionEnabled && (
                    <TableCell className="w-12">
                      <label className="inline-flex min-h-11 min-w-11 items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={
                            getRowSelectionLabel?.(row) ??
                            `Select row ${String(getRowId(row))}`
                          }
                          checked={selectedSet.has(getRowId(row))}
                          disabled={!isRowSelectable(row)}
                          onChange={(event) =>
                            changeRowSelection(row, event.currentTarget.checked)
                          }
                          className="size-4 cursor-pointer rounded border-border-strong accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed"
                        />
                      </label>
                    </TableCell>
                  )}
                  {columns.map((column) => (
                    <TableCell
                      key={column.id}
                      className={cn(
                        column.align === 'right' && 'text-right tabular-nums',
                      )}
                    >
                      {column.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-col gap-2 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
          <p aria-live="polite">{resultSummary}</p>
          <p>
            Page {page} of {pageCount}
          </p>
        </div>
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

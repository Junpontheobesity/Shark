import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import type { Category } from '../types'
import { useCategories } from '../hooks'
import { CategoryDialog } from '../components/CategoryDialog'

function parsePositivePage(value: string | null): number {
  const page = Number(value ?? '1')
  return Number.isInteger(page) && page > 0 ? page : 1
}

export function CategoriesPage() {
  const { role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositivePage(searchParams.get('page'))
  const pageSize = 20
  const categories = useCategories({ page, page_size: pageSize })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] =
    useState<Category | null>(null)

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

  function openCreate() {
    setSelectedCategory(null)
    setDialogOpen(true)
  }

  function openEdit(category: Category) {
    setSelectedCategory(category)
    setDialogOpen(true)
  }

  const columns: readonly DataTableColumn<Category>[] = [
    {
      id: 'name',
      header: 'Name',
      cell: (category) => (
        <span className="font-medium text-foreground">{category.name}</span>
      ),
    },
    {
      id: 'description',
      header: 'Description',
      cell: (category) => (
        <span className="text-secondary">
          {category.description || 'No description'}
        </span>
      ),
    },
    ...(role === 'admin'
      ? [
          {
            id: 'actions',
            header: 'Actions',
            cell: (category: Category) => (
              <button
                type="button"
                aria-label={`Edit ${category.name}`}
                onClick={() => openEdit(category)}
                className="inline-flex min-h-8 items-center justify-center rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Edit
              </button>
            ),
          },
        ]
      : []),
  ]

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Categories
          </h1>
          <p className="mt-0.5 text-sm text-secondary">
            Flat product groupings for catalog organization and reporting
          </p>
        </div>
        {role === 'admin' && (
          <Button size="sm" onClick={openCreate}>
            <Plus aria-hidden="true" className="size-4" />
            New category
          </Button>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={categories.data?.results ?? []}
        getRowId={(category) => category.id}
        page={page}
        pageSize={pageSize}
        total={categories.data?.count ?? 0}
        sort={null}
        onPageChange={changePage}
        onSortChange={() => undefined}
        isLoading={categories.isLoading}
        onRetry={() => void categories.refetch()}
        error={
          categories.error ? 'Categories could not be loaded.' : undefined
        }
        emptyMessage="No categories found."
      />
      {role === 'admin' && (
        <CategoryDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          category={selectedCategory}
        />
      )}
    </section>
  )
}

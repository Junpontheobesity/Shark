import { useState } from 'react'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { useAuth } from '@/features/auth/useAuth'
import type { Category } from '@/types/category'
import { useCategories } from '../hooks'
import { CategoryDialog } from '../components/CategoryDialog'

export function CategoriesPage() {
  const { role } = useAuth()
  const categories = useCategories({ page_size: 20 })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] =
    useState<Category | null>(null)

  function openCreate() {
    setSelectedCategory(null)
    setDialogOpen(true)
  }

  function openEdit(category: Category) {
    setSelectedCategory(category)
    setDialogOpen(true)
  }

  const columns: readonly DataTableColumn<Category>[] = [
    { id: 'name', header: 'Name', cell: (category) => category.name },
    {
      id: 'description',
      header: 'Description',
      cell: (category) => category.description || 'No description',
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
                className="text-sm font-medium text-slate-700 underline-offset-4 hover:underline"
              >
                Edit
              </button>
            ),
          },
        ]
      : []),
  ]

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">Categories</h1>
        {role === 'admin' && (
          <button
            type="button"
            onClick={openCreate}
            className="h-11 rounded-md bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-800"
          >
            New
          </button>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={categories.data?.results ?? []}
        getRowId={(category) => category.id}
        page={1}
        pageSize={20}
        total={categories.data?.count ?? 0}
        sort={null}
        onPageChange={() => undefined}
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

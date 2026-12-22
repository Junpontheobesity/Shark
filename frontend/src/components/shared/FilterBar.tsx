import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export interface FilterOption {
  value: string
  label: string
}

export interface FilterDefinition {
  key: string
  label: string
  options: FilterOption[]
}

interface FilterBarProps {
  filters?: FilterDefinition[]
  showSearch?: boolean
  searchKey?: string
  searchLabel?: string
  debounceMs?: number
}

export function FilterBar({
  filters = [],
  showSearch = true,
  searchKey = 'search',
  searchLabel = 'Search',
  debounceMs = 300,
}: FilterBarProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get(searchKey) ?? ''
  const [search, setSearch] = useState(urlSearch)
  const previousUrlSearch = useRef(urlSearch)
  const searchEdited = useRef(false)

  useEffect(() => {
    if (!showSearch) return
    if (previousUrlSearch.current !== urlSearch) {
      previousUrlSearch.current = urlSearch
      searchEdited.current = false
      setSearch(urlSearch)
    }
  }, [showSearch, urlSearch])

  useEffect(() => {
    if (!showSearch) return
    const timer = window.setTimeout(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          const value = search.trim()
          const previousValue = next.get(searchKey) ?? ''
          if (value) {
            next.set(searchKey, value)
          } else {
            next.delete(searchKey)
          }
          if (searchEdited.current && previousValue !== value) {
            next.delete('page')
          }
          searchEdited.current = false
          return next
        },
        { replace: true },
      )
    }, debounceMs)

    return () => window.clearTimeout(timer)
  }, [debounceMs, search, searchKey, setSearchParams, showSearch])

  function updateFilter(key: string, value: string) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) {
          next.set(key, value)
        } else {
          next.delete(key)
        }
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-end">
      {showSearch && (
        <div className="min-w-52 flex-1">
          <Label htmlFor="filter-search" className="text-xs font-medium text-secondary">{searchLabel}</Label>
          <Input
            id="filter-search"
            type="search"
            aria-label={searchLabel}
            value={search}
            onChange={(event) => {
              searchEdited.current = true
              setSearch(event.currentTarget.value)
            }}
            className="mt-1"
          />
        </div>
      )}
      {filters.map((filter) => {
        const value = searchParams.get(filter.key) ?? ''
        return (
          <div className="min-w-40" key={filter.key}>
            <Label htmlFor={`filter-${filter.key}`} className="text-xs font-medium text-secondary">{filter.label}</Label>
            <div className="mt-1 flex items-center gap-1">
              <Select
                value={value}
                onValueChange={(nextValue) =>
                  updateFilter(filter.key, nextValue)
                }
              >
                <SelectTrigger
                  id={`filter-${filter.key}`}
                  aria-label={filter.label}
                >
                  <SelectValue placeholder={`All ${filter.label}`} />
                </SelectTrigger>
                <SelectContent>
                  {filter.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {value && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label={`Clear ${filter.label}`}
                  onClick={() => updateFilter(filter.key, '')}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

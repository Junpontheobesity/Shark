import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { FilterBar } from './FilterBar'

const filters = [
  {
    key: 'category',
    label: 'Category',
    options: [
      { value: '1', label: 'Phones' },
      { value: '2', label: 'Tablets' },
    ],
  },
]

function LocationOutput() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <>
      <output data-testid="location-search">{location.search}</output>
      <button
        type="button"
        onClick={() =>
          navigate('/products?page=3&search=monitor&category=2&keep=back')
        }
      >
        Change URL
      </button>
    </>
  )
}

function renderFilterBar(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <FilterBar filters={filters} debounceMs={250} />
      <LocationOutput />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.useRealTimers()
})

beforeAll(() => {
  if (!Element.prototype.scrollIntoView) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      value: vi.fn(),
      writable: true,
    })
  }
})

describe('FilterBar', () => {
  it('initializes search and configured filters from the URL', () => {
    renderFilterBar('/products?search=laptop&category=1&keep=original')

    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
      'laptop',
    )
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent(
      'Phones',
    )
  })

  it('writes selected filters to the URL without dropping unrelated parameters', async () => {
    const user = userEvent.setup()
    renderFilterBar('/products?search=laptop&keep=original')

    await user.click(screen.getByRole('combobox', { name: 'Category' }))
    await user.click(await screen.findByRole('option', { name: 'Tablets' }))

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent(
        'search=laptop',
      )
      expect(screen.getByTestId('location-search')).toHaveTextContent(
        'category=2',
      )
      expect(screen.getByTestId('location-search')).toHaveTextContent(
        'keep=original',
      )
    })
  })

  it('clears a selected filter, resets page, and preserves unrelated parameters', async () => {
    const user = userEvent.setup()
    renderFilterBar(
      '/products?page=3&category=1&is_active=false&keep=original',
    )

    await user.click(screen.getByRole('button', { name: 'Clear Category' }))

    await waitFor(() => {
      const locationSearch = screen.getByTestId('location-search').textContent
      expect(locationSearch).not.toContain('category=')
      expect(locationSearch).not.toContain('page=')
      expect(locationSearch).toContain('is_active=false')
      expect(locationSearch).toContain('keep=original')
    })
  })

  it('clears search, resets page, and preserves filter and unrelated parameters', async () => {
    vi.useFakeTimers()
    renderFilterBar(
      '/products?page=3&search=laptop&category=1&keep=original',
    )

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value: '' },
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    const locationSearch = screen.getByTestId('location-search').textContent
    expect(locationSearch).not.toContain('search=')
    expect(locationSearch).not.toContain('page=')
    expect(locationSearch).toContain('category=1')
    expect(locationSearch).toContain('keep=original')
  })

  it('debounced search resets page and preserves unrelated parameters', async () => {
    vi.useFakeTimers()
    renderFilterBar('/products?page=3&keep=original')

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value: '  speaker  ' },
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    const locationSearch = screen.getByTestId('location-search').textContent
    expect(locationSearch).toContain('search=speaker')
    expect(locationSearch).not.toContain('page=')
    expect(locationSearch).toContain('keep=original')
  })

  it('typing the exact existing search preserves page', async () => {
    vi.useFakeTimers()
    renderFilterBar('/products?page=3&search=laptop&keep=original')

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value: 'lap' },
    })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value: 'laptop' },
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(screen.getByTestId('location-search')).toHaveTextContent(
      'page=3',
    )
  })

  it('external URL navigation updates search without resetting page', () => {
    vi.useFakeTimers()
    renderFilterBar('/products?page=3&search=laptop&keep=original')

    fireEvent.click(screen.getByRole('button', { name: 'Change URL' }))

    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
      'monitor',
    )
    expect(screen.getByTestId('location-search')).toHaveTextContent(
      'page=3',
    )
  })

  it('debounces search into the URL and follows subsequent URL navigation', async () => {
    vi.useFakeTimers()
    renderFilterBar('/products?category=1&keep=original')

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value: 'speaker' },
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(screen.getByTestId('location-search')).toHaveTextContent(
      'search=speaker',
    )
    expect(screen.getByTestId('location-search')).toHaveTextContent(
      'category=1',
    )
    expect(screen.getByTestId('location-search')).toHaveTextContent(
      'keep=original',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Change URL' }))
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
      'monitor',
    )
  })

  it('omits search input when showSearch is false while keeping dropdown URL sync', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/suppliers?page=3&keep=original']}>
        <FilterBar filters={filters} showSearch={false} debounceMs={250} />
        <LocationOutput />
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('searchbox', { name: 'Search' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'Category' }))
    await user.click(await screen.findByRole('option', { name: 'Tablets' }))

    await waitFor(() => {
      const locationSearch = screen.getByTestId('location-search').textContent
      expect(locationSearch).toContain('category=2')
      expect(locationSearch).toContain('keep=original')
      expect(locationSearch).not.toContain('page=')
    })
  })
})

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
        onClick={() => navigate('/products?search=monitor&category=2&keep=back')}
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
})

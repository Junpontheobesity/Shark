import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  document: {
    isLoading: false,
    error: null,
    data: {
      id: 20,
      doc_number: 'ISS-00020',
      doc_type: 'ISSUE',
      po: null,
      reason_code: 'INTERNAL_USE',
      note: null,
      created_by: 2,
      created_by_name: 'Ana Reyes',
      created_at: '2026-12-17T05:00:00Z',
      transactions: [
        {
          id: 31,
          doc: 20,
          doc_type: 'ISSUE',
          created_by_name: 'Ana Reyes',
          product: 12,
          product_sku: 'AUD-SPK-012',
          product_name: 'Bluetooth Speaker',
          quantity_change: -2,
          balance_after: 3,
          unit_cost: '25.00',
          po_item: null,
          created_at: '2026-12-17T05:00:00Z',
        },
      ],
    },
  },
}))

vi.mock('@/features/stock/hooks', () => ({
  useStockDocument: () => mocks.document,
}))

import { StockDocumentDetailPage } from './StockDocumentDetailPage'

describe('StockDocumentDetailPage', () => {
  beforeEach(() => {
    mocks.document.isLoading = false
    mocks.document.error = null
  })

  it('renders document header and nested ledger lines', () => {
    render(
      <MemoryRouter initialEntries={['/stock/documents/20']}>
        <Routes>
          <Route
            path="/stock/documents/:id"
            element={<StockDocumentDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'ISS-00020' })).toBeInTheDocument()
    expect(screen.getByText('INTERNAL_USE')).toBeInTheDocument()
    expect(screen.getByText('Ana Reyes')).toBeInTheDocument()
    expect(screen.getByText('Bluetooth Speaker')).toBeInTheDocument()
    expect(screen.getByText('AUD-SPK-012')).toBeInTheDocument()
    expect(screen.getByText('-2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to stock history' })).toHaveAttribute(
      'href',
      '/stock/history',
    )
  })

  it('does not render document data for an invalid ID', () => {
    render(
      <MemoryRouter initialEntries={['/stock/documents/not-an-id']}>
        <Routes>
          <Route
            path="/stock/documents/:id"
            element={<StockDocumentDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Document not found')
  })
})

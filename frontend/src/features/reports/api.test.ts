import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
}))

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: mocks.get,
  },
}))

import {
  exportLowStockCsv,
  exportStockOnHandCsv,
  parseContentDispositionFilename,
} from './api'

describe('reports CSV export API', () => {
  const createObjectURL = vi.fn(() => 'blob:mock-url')
  const revokeObjectURL = vi.fn()
  let clickedDownload = ''
  let clickedHref = ''

  beforeEach(() => {
    vi.clearAllMocks()
    clickedDownload = ''
    clickedHref = ''
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      function (this: HTMLAnchorElement) {
        clickedDownload = this.download
        clickedHref = this.href
      },
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('parses quoted and unquoted Content-Disposition filenames', () => {
    expect(
      parseContentDispositionFilename(
        'attachment; filename="stock-on-hand-20261222.csv"',
        'fallback.csv',
      ),
    ).toBe('stock-on-hand-20261222.csv')
    expect(
      parseContentDispositionFilename(
        'attachment; filename=low-stock-20261222.csv; size=42',
        'fallback.csv',
      ),
    ).toBe('low-stock-20261222.csv')
    expect(parseContentDispositionFilename(undefined, 'fallback.csv')).toBe(
      'fallback.csv',
    )
  })

  it('exports stock-on-hand CSV using server filename and revokes object URL', async () => {
    mocks.get.mockResolvedValue({
      data: new Blob(['sku,name\nP1,Phone'], { type: 'text/csv' }),
      headers: {
        'content-disposition':
          'attachment; filename="stock-on-hand-20261222.csv"',
      },
    })

    await exportStockOnHandCsv(3)

    expect(mocks.get).toHaveBeenCalledWith('/reports/stock-on-hand/export/', {
      params: { category: 3 },
      responseType: 'blob',
    })
    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(clickedHref).toBe('blob:mock-url')
    expect(clickedDownload).toBe('stock-on-hand-20261222.csv')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })

  it('exports low-stock CSV without category and uses dated fallback filename', async () => {
    mocks.get.mockResolvedValue({
      data: new Blob(['sku,name\nP2,Cable'], { type: 'text/csv' }),
      headers: {},
    })

    await exportLowStockCsv()

    expect(mocks.get).toHaveBeenCalledWith('/reports/low-stock/export/', {
      params: undefined,
      responseType: 'blob',
    })
    expect(clickedDownload).toMatch(/^low-stock-\d{8}\.csv$/)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })
})

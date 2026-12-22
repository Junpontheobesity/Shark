import { apiClient } from '@/lib/apiClient'
import type {
  LowStockRow,
  PaginatedReport,
  StockOnHandRow,
} from './types'

export interface ReportParams {
  page: number
  pageSize: number
  categoryId?: number
}

function reportParams(params: ReportParams): Record<string, number> {
  const query: Record<string, number> = {
    page: params.page,
    page_size: params.pageSize,
  }
  if (params.categoryId !== undefined) {
    query.category = params.categoryId
  }
  return query
}

export function parseContentDispositionFilename(
  header: string | undefined,
  fallback: string,
): string {
  if (!header) return fallback
  const quoted = header.match(/filename="([^"]+)"/i)
  if (quoted?.[1]) return quoted[1]
  const unquoted = header.match(/filename=([^;\s]+)/i)
  if (unquoted?.[1]) return unquoted[1]
  return fallback
}

function fallbackCsvFilename(prefix: string): string {
  const now = new Date()
  const yyyy = String(now.getFullYear())
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${prefix}-${yyyy}${mm}${dd}.csv`
}

async function downloadReportCsv(
  endpoint: string,
  fallbackPrefix: string,
  categoryId?: number,
): Promise<void> {
  const response = await apiClient.get<Blob>(endpoint, {
    params: categoryId !== undefined ? { category: categoryId } : undefined,
    responseType: 'blob',
  })
  const disposition = response.headers?.['content-disposition'] as
    | string
    | undefined
  const filename = parseContentDispositionFilename(
    disposition,
    fallbackCsvFilename(fallbackPrefix),
  )
  const url = URL.createObjectURL(response.data)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function getStockOnHandReport(
  params: ReportParams,
): Promise<PaginatedReport<StockOnHandRow>> {
  const response = await apiClient.get<PaginatedReport<StockOnHandRow>>(
    '/reports/stock-on-hand/',
    { params: reportParams(params) },
  )
  return response.data
}

export async function getLowStockReport(
  params: ReportParams,
): Promise<PaginatedReport<LowStockRow>> {
  const response = await apiClient.get<PaginatedReport<LowStockRow>>(
    '/reports/low-stock/',
    { params: reportParams(params) },
  )
  return response.data
}

export function exportStockOnHandCsv(categoryId?: number): Promise<void> {
  return downloadReportCsv(
    '/reports/stock-on-hand/export/',
    'stock-on-hand',
    categoryId,
  )
}

export function exportLowStockCsv(categoryId?: number): Promise<void> {
  return downloadReportCsv(
    '/reports/low-stock/export/',
    'low-stock',
    categoryId,
  )
}

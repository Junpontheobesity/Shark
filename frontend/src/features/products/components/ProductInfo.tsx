import { Badge } from '@/components/ui/badge'
import { StatusBadge } from '@/components/StatusBadge'
import type { ProductDetail } from '@/types/product'

export function ProductInfo({ product }: { product: ProductDetail }) {
  const rows: Array<{ label: string; value: string; mono?: boolean; tabular?: boolean }> = [
    { label: 'SKU', value: product.sku, mono: true },
    { label: 'Category ID', value: String(product.category), tabular: true },
    { label: 'Description', value: product.description || 'No description' },
    { label: 'Unit cost', value: `$${product.unit_cost}`, tabular: true },
    { label: 'Selling price', value: `$${product.selling_price}`, tabular: true },
    { label: 'Reorder level', value: String(product.reorder_level), tabular: true },
    { label: 'Quantity on hand', value: String(product.quantity_on_hand), tabular: true },
  ]

  return (
    <dl className="grid gap-x-6 gap-y-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
      {rows.map(({ label, value, mono, tabular }) => (
        <div key={label} className="min-w-0">
          <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
            {label}
          </dt>
          <dd
            className={`mt-1 break-words text-sm text-foreground ${
              mono ? 'font-mono font-medium' : tabular ? 'font-medium tabular-nums' : ''
            }`}
          >
            {value}
          </dd>
        </div>
      ))}
      <div>
        <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
          Serial tracking
        </dt>
        <dd className="mt-1">
          {product.tracks_serial ? (
            <Badge variant="info">Enabled</Badge>
          ) : (
            <Badge variant="outline">Disabled</Badge>
          )}
        </dd>
      </div>
      {product.stock_status && (
        <div>
          <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
            Stock status
          </dt>
          <dd className="mt-1">
            <StatusBadge status={product.stock_status} />
          </dd>
        </div>
      )}
      <div>
        <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-muted">
          Status
        </dt>
        <dd className="mt-1">
          <StatusBadge status={product.is_active ? 'Active' : 'Inactive'} />
        </dd>
      </div>
    </dl>
  )
}

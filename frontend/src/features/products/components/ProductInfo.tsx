import { StatusBadge } from '@/components/StatusBadge'
import type { ProductDetail } from '@/types/product'

export function ProductInfo({ product }: { product: ProductDetail }) {
  const rows = [
    ['SKU', product.sku],
    ['Category ID', String(product.category)],
    ['Description', product.description || 'No description'],
    ['Unit cost', product.unit_cost],
    ['Selling price', product.selling_price],
    ['Reorder level', String(product.reorder_level)],
    ['Quantity on hand', String(product.quantity_on_hand)],
    ['Serial tracking', product.tracks_serial ? 'Enabled' : 'Disabled'],
  ]

  return (
    <dl className="grid gap-x-6 gap-y-4 rounded-md border border-slate-200 bg-white p-4 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </dt>
          <dd className="mt-1 break-words text-sm text-slate-950">{value}</dd>
        </div>
      ))}
      <div>
        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Status
        </dt>
        <dd className="mt-1">
          <StatusBadge status={product.is_active ? 'Active' : 'Inactive'} />
        </dd>
      </div>
    </dl>
  )
}

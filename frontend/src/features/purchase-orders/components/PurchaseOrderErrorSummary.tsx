import type { PurchaseOrderErrorSummaryItem } from '../utils'

interface PurchaseOrderErrorSummaryProps {
  items: PurchaseOrderErrorSummaryItem[]
}

export function PurchaseOrderErrorSummary({
  items,
}: PurchaseOrderErrorSummaryProps) {
  if (items.length === 0) return null

  return (
    <div
      id="purchase-order-error-summary"
      role="alert"
      aria-labelledby="purchase-order-error-summary-title"
      tabIndex={-1}
      className="max-w-4xl rounded-lg border border-out-of-stock-border bg-out-of-stock-bg px-4 py-3 text-sm text-out-of-stock focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <h2 id="purchase-order-error-summary-title" className="font-semibold">
        Purchase order errors
      </h2>
      <ul className="mt-2 list-inside list-disc space-y-1">
        {items.map((item) => (
          <li key={`${item.id}-${item.message}`}>
            <a className="underline underline-offset-2" href={`#${item.id}`}>
              {item.label}: {item.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

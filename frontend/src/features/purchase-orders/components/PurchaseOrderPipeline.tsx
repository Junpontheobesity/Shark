import { Check, CircleX } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PurchaseOrderStatus } from '../types'

interface PurchaseOrderPipelineProps {
  status: PurchaseOrderStatus
  hasReceivedItems?: boolean
}

const pipelineSteps: Array<{
  status: Exclude<PurchaseOrderStatus, 'CANCELLED'>
  label: string
  activeClass: string
  dotClass: string
}> = [
  {
    status: 'DRAFT',
    label: 'Draft',
    activeClass: 'border-po-draft-border bg-po-draft-bg text-po-draft',
    dotClass: 'bg-po-draft',
  },
  {
    status: 'ORDERED',
    label: 'Ordered',
    activeClass: 'border-po-ordered-border bg-po-ordered-bg text-po-ordered',
    dotClass: 'bg-po-ordered',
  },
  {
    status: 'PARTIALLY_RECEIVED',
    label: 'Partial',
    activeClass: 'border-po-partial-border bg-po-partial-bg text-po-partial',
    dotClass: 'bg-po-partial',
  },
  {
    status: 'RECEIVED',
    label: 'Received',
    activeClass: 'border-po-received-border bg-po-received-bg text-po-received',
    dotClass: 'bg-po-received',
  },
]

const stepOrder: Record<Exclude<PurchaseOrderStatus, 'CANCELLED'>, number> = {
  DRAFT: 0,
  ORDERED: 1,
  PARTIALLY_RECEIVED: 2,
  RECEIVED: 3,
}

export function PurchaseOrderPipeline({
  status,
  hasReceivedItems = false,
}: PurchaseOrderPipelineProps) {
  if (status === 'CANCELLED') {
    return (
      <div
        role="status"
        aria-label="Purchase order status: Cancelled"
        className="flex flex-wrap items-center gap-2 rounded-lg border border-po-cancelled-border bg-po-cancelled-bg px-3.5 py-2.5 text-sm text-po-cancelled"
      >
        <CircleX aria-hidden="true" className="size-4 shrink-0" />
        <span className="font-semibold">Cancelled</span>
        <span className="text-xs">
          {hasReceivedItems
            ? 'Previously received stock remains in inventory. Only the unreceived remainder was cancelled.'
            : 'No stock was received against this purchase order.'}
        </span>
      </div>
    )
  }

  const currentIndex = stepOrder[status]

  return (
    <ol
      aria-label="Purchase order progress"
      className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface p-2.5 sm:grid-cols-4"
    >
      {pipelineSteps.map((step, index) => {
        const isCurrent = index === currentIndex
        const isComplete = index < currentIndex
        return (
          <li
            key={step.status}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn(
              'flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
              isCurrent
                ? step.activeClass
                : isComplete
                  ? 'border-in-stock-border bg-in-stock-bg/50 text-in-stock'
                  : 'border-transparent bg-surface-subtle text-muted',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-5 shrink-0 items-center justify-center rounded-full text-[0.625rem] font-semibold tabular-nums',
                isCurrent
                  ? `${step.dotClass} text-white`
                  : isComplete
                    ? 'bg-in-stock text-white'
                    : 'border border-border-strong bg-surface text-muted',
              )}
            >
              {isComplete ? <Check className="size-3" /> : index + 1}
            </span>
            <span className="truncate">{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

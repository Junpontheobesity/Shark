import { X } from 'lucide-react'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DrawerContent,
} from '@/components/ui/dialog'
import { useReceiveStock } from '@/features/stock/hooks'
import { useRequestKey } from '@/features/stock/useRequestKey'
import type { PurchaseOrder, PurchaseOrderLine } from '../types'
import { PurchaseOrderReceiveForm } from './PurchaseOrderReceiveForm'

interface PurchaseOrderReceiveDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  purchaseOrder: PurchaseOrder
  outstandingLines: PurchaseOrderLine[]
  canCancelRemainder?: boolean
  onRequestCancelRemainder?: () => void
}

export function PurchaseOrderReceiveDrawer({
  open,
  onOpenChange,
  purchaseOrder,
  outstandingLines,
  canCancelRemainder = false,
  onRequestCancelRemainder,
}: PurchaseOrderReceiveDrawerProps) {
  const receive = useReceiveStock()
  const { requestKey, regenerateRequestKey } = useRequestKey()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="glass-bar flex shrink-0 items-start justify-between gap-3 border-b border-glass-border px-4 py-3 sm:px-5">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle>
                Receive <span className="font-mono">{purchaseOrder.po_number}</span>
              </DialogTitle>
              <StatusBadge status={purchaseOrder.status} showDot />
            </div>
            <DialogDescription>
              Post a partial or full stock receipt against outstanding lines.
            </DialogDescription>
          </DialogHeader>
          <button
            type="button"
            aria-label="Close receive drawer"
            onClick={() => onOpenChange(false)}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-secondary transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <PurchaseOrderReceiveForm
            layout="drawer"
            outstandingLines={outstandingLines}
            receivePending={receive.isPending}
            onCancelRemainder={
              canCancelRemainder && onRequestCancelRemainder
                ? () => {
                    onOpenChange(false)
                    onRequestCancelRemainder()
                  }
                : undefined
            }
            onSubmit={async (lines) => {
              await receive.mutateAsync({
                po: purchaseOrder.id,
                request_key: requestKey,
                lines,
              })
              regenerateRequestKey()
              toast.success('Stock received.')
              onOpenChange(false)
            }}
          />
        </div>
      </DrawerContent>
    </Dialog>
  )
}

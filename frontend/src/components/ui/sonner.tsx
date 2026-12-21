import { Toaster as SonnerToaster, type ToasterProps } from 'sonner'

export function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      position="top-right"
      closeButton
      duration={5000}
      toastOptions={{
        classNames: {
          toast: 'border border-border bg-surface text-foreground text-sm shadow-sm',
          success: 'border-in-stock-border',
          error: 'border-out-of-stock-border',
        },
      }}
      {...props}
    />
  )
}

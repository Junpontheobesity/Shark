import { Toaster as SonnerToaster, type ToasterProps } from 'sonner'

export function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      position="top-right"
      closeButton
      duration={5000}
      toastOptions={{
        classNames: {
          toast: 'text-sm',
          success: 'border-emerald-200',
          error: 'border-red-200',
        },
      }}
      {...props}
    />
  )
}

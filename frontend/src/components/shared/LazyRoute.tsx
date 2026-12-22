import { Suspense, type ComponentType } from 'react'
import { LoadingState } from '@/components/shared/QueryState'

export function LazyRoute({ component: Component }: { component: ComponentType }) {
  return (
    <Suspense fallback={<LoadingState label="Loading page..." />}>
      <Component />
    </Suspense>
  )
}

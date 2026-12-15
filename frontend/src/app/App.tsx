import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { appRoutes } from './router'
import { AppProviders } from './providers'

const router = createBrowserRouter(appRoutes)

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}

import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { useProduct } from '../hooks'
import { ProductInfo } from '../components/ProductInfo'

export function ProductDetailPage() {
  const { id } = useParams()
  const productId = Number(id)
  const { role } = useAuth()
  const product = useProduct(productId)

  if (product.isLoading) {
    return (
      <section role="status" className="text-sm text-slate-600">
        Loading product...
      </section>
    )
  }

  if (product.error) {
    return (
      <section role="alert" className="text-sm text-red-700">
        Product could not be loaded.
      </section>
    )
  }

  if (!product.data) {
    return (
      <section role="status" className="text-sm text-slate-600">
        Product not found.
      </section>
    )
  }

  return (
    <section className="space-y-5">
      <Link
        to="/products"
        className="inline-flex text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
      >
        Back to products
      </Link>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">{product.data.name}</h1>
        {role === 'admin' && (
          <Link
            to={`/products/${product.data.id}/edit`}
            className="inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Edit product
          </Link>
        )}
      </div>
      <ProductInfo product={product.data} />
    </section>
  )
}

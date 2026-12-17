import { connectDB } from '@/lib/mongodb'
import { Product } from '@/models/Product'
import { Category } from '@/models/Category'
import { Business } from '@/models/Business'

function isPublicAssetReference(value: string): boolean {
  if (value.startsWith('/')) {
    return !value.startsWith('//') && !value.includes('\\\\') && !value.split('/').includes('..')
  }

  try {
    const url = new URL(value)
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

export async function getPublicProductById(id: string) {
  await connectDB()
  const product: any = await Product.findById(id).lean()
  if (!product || product.deletedAt) return null

  const category: any = await Category.findById(product.categoryId).lean()
  if (!category || !category.isActive || category.deletedAt) return null

  const business: any = await Business.findById(product.businessId).lean()
  if (!business || business.deletedAt) return null

  return {
    id: String(product._id),
    name: product.name,
    description: product.description ?? null,
    price: Number(product.price),
    images: (product.images || []).filter(isPublicAssetReference),
    sku: product.sku ?? null,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    categoryId: String(product.categoryId),
    category: { id: String(category._id), name: category.name, slug: category.slug },
    shop: {
      id: String(business._id),
      name: business.name,
      description: business.description ?? null,
      logoUrl: business.logo && isPublicAssetReference(business.logo) ? business.logo : null,
      verified: business.verified,
    },
  }
}

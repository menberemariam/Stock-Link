import { connectDB } from '@/lib/mongodb'
import { Product } from '@/models/Product'
import { Category } from '@/models/Category'
import { Business } from '@/models/Business'
import type { ProductQuery } from './products.schema'

export async function getProducts(query: ProductQuery) {
  await connectDB()

  const categoryFilter: any = { isActive: true, deletedAt: null }
  if (query.categoryId) categoryFilter._id = query.categoryId

  const allowedCategories = await Category.find(categoryFilter).select('_id').lean()
  const allowedCategoryIds = allowedCategories.map((c: any) => String(c._id))

  const where: any = {
    deletedAt: null,
    categoryId: { $in: allowedCategoryIds },
  }

  // business not deleted
  const businesses = await Business.find({ deletedAt: null }).select('_id').lean()
  const businessIds = businesses.map((b: any) => String(b._id))
  where.businessId = { $in: businessIds }

  if (query.search) {
    where.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } },
      { sku: { $regex: query.search, $options: 'i' } },
    ]
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {}
    if (query.minPrice !== undefined) where.price.$gte = query.minPrice
    if (query.maxPrice !== undefined) where.price.$lte = query.maxPrice
  }

  const sortField = query.sortBy === 'price' ? 'price' : query.sortBy === 'name' ? 'name' : 'createdAt'
  const sort: any = { [sortField]: query.sortOrder === 'asc' ? 1 : -1, _id: 1 }

  const [products, total] = await Promise.all([
    Product.find(where).sort(sort).skip((query.page - 1) * query.limit).limit(query.limit).lean(),
    Product.countDocuments(where),
  ])

  const categoriesById = new Map<string, any>()
  const cats = await Category.find({ _id: { $in: products.map((p: any) => p.categoryId) } }).lean()
  cats.forEach((c: any) => categoriesById.set(String(c._id), c))

  const totalPages = Math.ceil(total / query.limit)
  return {
    products: products.map((product: any) => ({
      id: String(product._id),
      name: product.name,
      description: product.description ?? null,
      price: Number(product.price),
      images: product.images || [],
      categoryId: String(product.categoryId),
      category: {
        id: String(product.categoryId),
        name: categoriesById.get(String(product.categoryId))?.name ?? null,
      },
      createdAt: product.createdAt,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1 && total > 0,
    },
  }
}

import { connectDB } from '@/lib/mongodb'
import { Category } from '@/models/Category'

export async function getPublicCategories() {
  await connectDB()
  const categories = await Category.find({ isActive: true, deletedAt: null })
    .sort({ name: 1, _id: 1 })
    .select('name slug description image')
    .lean()

  return categories.map((c: any) => ({
    id: String(c._id),
    name: c.name,
    slug: c.slug,
    description: c.description ?? null,
    image: c.image ?? null,
  }))
}

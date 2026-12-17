import { connectDB } from '@/lib/mongodb'
import { User } from '@/models/User'
import { ApiError } from '@/lib/api-error'
import type { UpdateProfileInput } from './user.schema'

export async function getOwnProfile(userId: string) {
  await connectDB()
  const user: any = await User.findById(userId).lean()
  if (!user || user.deletedAt) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')
  if (user.status === 'SUSPENDED') throw new ApiError('Account is suspended', 403, 'FORBIDDEN')
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  }
}

export async function updateOwnProfile(userId: string, input: UpdateProfileInput) {
  await connectDB()
  const user: any = await User.findById(userId)
  if (!user || user.deletedAt) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')
  if (user.status === 'SUSPENDED') throw new ApiError('Account is suspended', 403, 'FORBIDDEN')

  if (input.name !== undefined) user.name = input.name
  if (input.phone !== undefined) user.phone = input.phone

  await user.save()
  return getOwnProfile(userId)
}

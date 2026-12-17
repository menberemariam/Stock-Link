import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import { authOptions } from '@/lib/auth'
import { getOwnProfile, updateOwnProfile } from '@/features/users/user.service'
import { updateProfileSchema } from '@/features/users/user.schema'
import { validateBody } from '@/lib/validation'
import { ApiError, handleApiError } from '@/lib/api-error'
import { successResponse } from '@/lib/api-response'

async function resolveUserId(request: NextRequest): Promise<string | null> {
  const authorization = request.headers.get('authorization')
  if (authorization) {
    if (!/^Bearer\s+\S+$/i.test(authorization)) return null
    const token = await getToken({ req: request })
    return typeof token?.id === 'string' ? token.id : null
  }
  const session = await getServerSession(authOptions)
  return session?.user?.id ?? null
}

export async function GET(request: NextRequest) {
  try {
    const userId = await resolveUserId(request)
    if (!userId) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')
    const user = await getOwnProfile(userId)
    return successResponse({ user }, 200, 'Profile retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const userId = await resolveUserId(request)
    if (!userId) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')

    const validation = await validateBody(request, updateProfileSchema)
    if (validation.error) return validation.error
    if (!validation.data) return validation.error as any

    const user = await updateOwnProfile(userId, validation.data)
    return successResponse({ user }, 200, 'Profile updated successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

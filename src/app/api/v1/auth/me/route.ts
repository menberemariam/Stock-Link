import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import { authOptions } from '@/lib/auth'
import { getCurrentUser } from '@/features/auth/auth.service'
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

    const user = await getCurrentUser(userId)
    return successResponse({ user }, 200, 'Current user retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

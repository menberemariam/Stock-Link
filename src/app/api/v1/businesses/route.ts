import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import { authOptions } from '@/lib/auth'
import { createBusiness, listBusinessesForUser } from '@/features/businesses/business.service'
import { createBusinessSchema } from '@/features/businesses/business.schema'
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
    const businesses = await listBusinessesForUser(userId)
    return successResponse(businesses, 200, 'Businesses retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await resolveUserId(request)
    if (!userId) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')

    const validation = await validateBody(request, createBusinessSchema)
    if (validation.error) return validation.error
    if (!validation.data) return validation.error as any

    const business = await createBusiness(userId, validation.data)
    return successResponse(business, 201, 'Business created successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

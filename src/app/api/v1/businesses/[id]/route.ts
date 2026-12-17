import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import { authOptions } from '@/lib/auth'
import { getBusiness, updateBusiness } from '@/features/businesses/business.service'
import { updateBusinessSchema } from '@/features/businesses/business.schema'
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

type RouteContext = { params: { id: string } }

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await resolveUserId(request)
    if (!userId) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')
    const business = await getBusiness(userId, params.id)
    return successResponse(business, 200, 'Business retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await resolveUserId(request)
    if (!userId) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')

    const validation = await validateBody(request, updateBusinessSchema)
    if (validation.error) return validation.error
    if (!validation.data) return validation.error as any

    const business = await updateBusiness(userId, params.id, validation.data)
    return successResponse(business, 200, 'Business updated successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

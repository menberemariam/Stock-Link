import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import { authOptions } from '@/lib/auth'
import { updateMember, removeMember } from '@/features/businesses/business.service'
import { updateMemberSchema } from '@/features/businesses/business.schema'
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

type RouteContext = { params: { id: string; memberId: string } }

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await resolveUserId(request)
    if (!userId) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')

    const validation = await validateBody(request, updateMemberSchema)
    if (validation.error) return validation.error
    if (!validation.data) return validation.error as any

    const member = await updateMember(userId, params.id, params.memberId, validation.data)
    return successResponse(member, 200, 'Member updated successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await resolveUserId(request)
    if (!userId) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')

    const member = await removeMember(userId, params.id, params.memberId)
    return successResponse(member, 200, 'Member removed successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

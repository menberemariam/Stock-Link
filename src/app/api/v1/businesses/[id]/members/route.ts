import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import { authOptions } from '@/lib/auth'
import { listMembers, inviteMember } from '@/features/businesses/business.service'
import { inviteMemberSchema } from '@/features/businesses/business.schema'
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
    const members = await listMembers(userId, params.id)
    return successResponse(members, 200, 'Members retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await resolveUserId(request)
    if (!userId) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')

    const validation = await validateBody(request, inviteMemberSchema)
    if (validation.error) return validation.error
    if (!validation.data) return validation.error as any

    const member = await inviteMember(userId, params.id, validation.data as any)
    return successResponse(member, 201, 'Member invited successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

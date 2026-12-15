import { getServerSession } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { ApiError, errorResponse, handleApiError } from '@/lib/api-error'
import { successResponse } from '@/lib/api-response'
import { prisma } from '@/lib/prisma'

const objectId = /^[a-f\d]{24}$/i
const locationSchema = z.object({
  name: z.string().trim().min(1),
  address: z.string().trim().min(1),
  phone: z.string().trim().regex(/^\+?[1-9]\d{6,14}$/, 'Enter a valid phone number'),
  city: z.string().trim().optional(),
  country: z.string().trim().optional(),
}).strict()

type RouteContext = { params: { id: string } }

async function getBusinessAccess(request: Request, id: string) {
  const authorization = request.headers.get('authorization')
  let user: { id: string; role?: string } | null = null

  if (authorization) {
    if (!/^Bearer\s+\S+$/i.test(authorization)) {
      throw new ApiError('A valid bearer token is required', 401, 'UNAUTHORIZED')
    }

    const token = await getToken({ req: request as NextRequest })
    if (typeof token?.id === 'string') {
      user = { id: token.id, role: typeof token.role === 'string' ? token.role : undefined }
    }
  } else {
    const session = await getServerSession(authOptions)
    if (session?.user?.id) {
      user = { id: session.user.id, role: session.user.role }
    }
  }

  if (!user) throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')
  if (!objectId.test(id)) throw new ApiError('Business not found', 404, 'NOT_FOUND')

  const business = await prisma.business.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, ownerId: true },
  })
  if (!business) throw new ApiError('Business not found', 404, 'NOT_FOUND')

  const isAdmin = user.role === 'admin'
  const isOwner = business.ownerId === user.id
  if (!isAdmin && !isOwner) {
    throw new ApiError('You do not have access to this business', 403, 'FORBIDDEN')
  }

  return { business, isAdmin, isOwner }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const { business, isAdmin, isOwner } = await getBusinessAccess(request, params.id)
    if (!isAdmin && !isOwner) throw new ApiError('Permission location.manage is required', 403, 'FORBIDDEN')

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return errorResponse('Invalid JSON request body', 400, 'BAD_REQUEST')
    }
    const parsed = locationSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(
        'Request validation failed',
        400,
        'BAD_REQUEST',
        parsed.error.issues.map((issue) => ({ field: issue.path.join('.') || 'body', message: issue.message }))
      )
    }

    const location = await prisma.businessLocation.create({
      data: { ...parsed.data, businessId: business.id },
      select: {
        id: true,
        businessId: true,
        name: true,
        address: true,
        phone: true,
        city: true,
        country: true,
        createdAt: true,
      },
    })
    return successResponse(location, 201, 'Shop location created successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { business } = await getBusinessAccess(request, params.id)
    const locations = await prisma.businessLocation.findMany({
      where: { businessId: business.id },
      select: {
        id: true,
        businessId: true,
        name: true,
        address: true,
        phone: true,
        city: true,
        country: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    })
    return successResponse(locations, 200, 'Business locations retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

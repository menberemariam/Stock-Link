import { getServerSession } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { ApiError, errorResponse, handleApiError } from '@/lib/api-error'
import { successResponse } from '@/lib/api-response'
import { connectDB } from '@/lib/mongodb'
import { Business } from '@/models/Business'
import { BusinessLocation } from '@/models/BusinessLocation'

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

  await connectDB()
  const business = await Business.findById(id).lean()
  if (!business || (business as any).deletedAt) throw new ApiError('Business not found', 404, 'NOT_FOUND')

  const isAdmin = user.role === 'admin'
  const isOwner = String((business as any).ownerId) === user.id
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

    await connectDB()
    const location = await BusinessLocation.create({ ...parsed.data, businessId: (business as any)._id ?? params.id })

    return successResponse(
      {
        id: String(location._id),
        businessId: String(location.businessId),
        name: location.name,
        address: location.address,
        phone: location.phone,
        city: location.city ?? null,
        country: location.country ?? null,
        createdAt: location.createdAt,
      },
      201,
      'Shop location created successfully'
    )
  } catch (error) {
    return handleApiError(error)
  }
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { business } = await getBusinessAccess(request, params.id)
    await connectDB()
    const locations = await BusinessLocation.find({ businessId: (business as any)._id ?? params.id })
      .sort({ createdAt: 1, _id: 1 })
      .lean()

    const mapped = locations.map((l: any) => ({
      id: String(l._id),
      businessId: String(l.businessId),
      name: l.name,
      address: l.address,
      phone: l.phone,
      city: l.city ?? null,
      country: l.country ?? null,
      createdAt: l.createdAt,
    }))

    return successResponse(mapped, 200, 'Business locations retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

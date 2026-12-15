import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getServerSession, getToken, findFirst, create, findMany } = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  getToken: vi.fn(),
  findFirst: vi.fn(),
  create: vi.fn(),
  findMany: vi.fn(),
}))

vi.mock('next-auth', () => ({ getServerSession }))
vi.mock('next-auth/jwt', () => ({ getToken }))
vi.mock('@/lib/auth', () => ({ authOptions: {} }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    business: { findFirst },
    businessLocation: { create, findMany },
  },
}))

import { GET, POST } from '@/app/api/v1/businesses/[id]/locations/route'

const businessId = '507f1f77bcf86cd799439011'
const ownerId = 'owner-1'
const business = { id: businessId, ownerId }
const location = {
  id: '507f191e810c19729de860ea',
  businessId,
  name: 'Bole Branch',
  address: 'Bole, Addis Ababa',
  phone: '+251911234567',
  city: 'Addis Ababa',
  country: 'Ethiopia',
  createdAt: new Date('2026-11-21T10:00:00.000Z'),
}

function request(method: 'GET' | 'POST', body?: unknown) {
  return new Request(`http://localhost/api/v1/businesses/${businessId}/locations`, {
    method,
    ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
}

const context = { params: { id: businessId } }

describe('/api/v1/businesses/:id/locations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getServerSession.mockResolvedValue({ user: { id: ownerId, role: 'owner' } })
    getToken.mockResolvedValue(null)
    findFirst.mockResolvedValue(business)
  })

  it('creates a location for the requested business', async () => {
    create.mockResolvedValue(location)
    const response = await POST(request('POST', {
      name: location.name,
      address: location.address,
      phone: location.phone,
      city: location.city,
      country: location.country,
    }), context)
    const body = await response.json()

    expect(response.status).toBe(201)
    expect(body.message).toBe('Shop location created successfully')
    expect(body.data).toMatchObject({ id: location.id, businessId, name: location.name })
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ businessId }) }))
  })

  it('creates a location for the business owner using a verified bearer session token', async () => {
    getServerSession.mockResolvedValue(null)
    getToken.mockResolvedValue({ id: ownerId, role: 'owner' })
    create.mockResolvedValue(location)
    const response = await POST(new Request(`http://localhost/api/v1/businesses/${businessId}/locations`, {
      method: 'POST',
      headers: { authorization: 'Bearer signed-session-token', 'content-type': 'application/json' },
      body: JSON.stringify({ name: location.name, address: location.address, phone: location.phone }),
    }), context)

    expect(response.status).toBe(201)
    expect(getToken).toHaveBeenCalled()
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ businessId }) }))
  })

  it('rejects an invalid bearer token without falling back to a session cookie', async () => {
    getServerSession.mockResolvedValue({ user: { id: ownerId, role: 'owner' } })
    getToken.mockResolvedValue(null)
    const response = await POST(new Request(`http://localhost/api/v1/businesses/${businessId}/locations`, {
      method: 'POST',
      headers: { authorization: 'Bearer invalid', 'content-type': 'application/json' },
      body: JSON.stringify({ name: location.name, address: location.address, phone: location.phone }),
    }), context)

    expect(response.status).toBe(401)
    expect(getServerSession).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects invalid input with 400', async () => {
    const response = await POST(request('POST', { name: '', address: 'Bole', phone: 'invalid' }), context)
    expect(response.status).toBe(400)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects unauthenticated POST and GET requests', async () => {
    getServerSession.mockResolvedValue(null)

    const postResponse = await POST(request('POST', {
      name: location.name,
      address: location.address,
      phone: location.phone,
    }), context)
    const getResponse = await GET(request('GET'), context)

    expect(postResponse.status).toBe(401)
    expect(getResponse.status).toBe(401)
    expect(create).not.toHaveBeenCalled()
    expect(findMany).not.toHaveBeenCalled()
  })

  it('rejects POST when the user is neither the business owner nor an admin', async () => {
    getServerSession.mockResolvedValue({ user: { id: 'someone-else', role: 'owner' } })
    const response = await POST(request('POST', {
      name: location.name,
      address: location.address,
      phone: location.phone,
    }), context)

    expect(response.status).toBe(403)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects malformed business IDs before querying Prisma', async () => {
    const invalidContext = { params: { id: 'not-an-object-id' } }
    const postResponse = await POST(request('POST', {
      name: location.name,
      address: location.address,
      phone: location.phone,
    }), invalidContext)
    const getResponse = await GET(request('GET'), invalidContext)

    expect(postResponse.status).toBe(404)
    expect(getResponse.status).toBe(404)
    expect(findFirst).not.toHaveBeenCalled()
  })

  it('rejects unknown request-body fields', async () => {
    const response = await POST(request('POST', {
      name: location.name,
      address: location.address,
      phone: location.phone,
      unexpected: true,
    }), context)

    expect(response.status).toBe(400)
    expect(create).not.toHaveBeenCalled()
  })

  it('requires ownership or admin access', async () => {
    getServerSession.mockResolvedValue({ user: { id: 'someone-else', role: 'owner' } })
    const response = await GET(request('GET'), context)
    expect(response.status).toBe(403)
    expect(findMany).not.toHaveBeenCalled()
  })

  it('lists only locations attached to the requested business, including an empty list', async () => {
    findMany.mockResolvedValue([])
    const response = await GET(request('GET'), context)
    const body = await response.json()
    expect(response.status).toBe(200)
    expect(body.data).toEqual([])
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { businessId } }))
  })

  it('returns the locations Prisma found for this business', async () => {
    findMany.mockResolvedValue([location])
    const response = await GET(request('GET'), context)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data).toEqual([{ ...location, createdAt: location.createdAt.toISOString() }])
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { businessId } }))
  })

  it('returns 404 when the business does not exist', async () => {
    findFirst.mockResolvedValue(null)
    const response = await GET(request('GET'), context)
    expect(response.status).toBe(404)
  })
})

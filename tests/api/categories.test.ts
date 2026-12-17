import { beforeEach, describe, expect, it, vi } from 'vitest'

const { find, findChain } = vi.hoisted(() => {
  const findChain: any = { sort: vi.fn(), select: vi.fn(), lean: vi.fn() }
  findChain.sort.mockReturnValue(findChain)
  findChain.select.mockReturnValue(findChain)
  const find = vi.fn(() => findChain)
  return { find, findChain }
})

vi.mock('@/lib/mongodb', () => ({ connectDB: vi.fn().mockResolvedValue(undefined) }))
vi.mock('@/models/Category', () => ({ Category: { find } }))

import { GET } from '@/app/api/v1/categories/route'

describe('GET /api/v1/categories', () => {
  beforeEach(() => {
    find.mockClear()
    findChain.sort.mockClear()
    findChain.select.mockClear()
    findChain.lean.mockReset()
    findChain.sort.mockReturnValue(findChain)
    findChain.select.mockReturnValue(findChain)
  })

  it('returns public categories in the shared response format', async () => {
    findChain.lean.mockResolvedValueOnce([
      { _id: 'c-1', name: 'Clothing', slug: 'clothing', description: 'Clothing and fashion products', image: null },
      { _id: 'c-2', name: 'Electronics', slug: 'electronics', description: null, image: '/images/electronics.png' },
    ])

    const response = await GET()
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data).toEqual([
      { id: 'c-1', name: 'Clothing', slug: 'clothing', description: 'Clothing and fashion products', image: null },
      { id: 'c-2', name: 'Electronics', slug: 'electronics', description: null, image: '/images/electronics.png' },
    ])
    expect(find).toHaveBeenCalledWith({ isActive: true, deletedAt: null })
  })

  it('returns an empty array successfully when there are no categories', async () => {
    findChain.lean.mockResolvedValueOnce([])
    const response = await GET()
    const body = await response.json()
    expect(response.status).toBe(200)
    expect(body.data).toEqual([])
  })

  it('returns a sanitized error when the database query fails', async () => {
    findChain.lean.mockRejectedValueOnce(new Error('database credentials and SQL'))
    const response = await GET()
    const body = await response.json()
    expect(response.status).toBe(500)
    expect(body.error.code).toBe('INTERNAL_ERROR')
    expect(JSON.stringify(body)).not.toContain('database credentials and SQL')
  })
})

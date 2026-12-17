import { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { handleApiError } from '@/lib/api-error'
import { successResponse } from '@/lib/api-response'

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token?.id) {
      return successResponse({ message: 'Logged out' }, 200, 'Logged out successfully')
    }

    // Client discards the token; server-side blacklist can be added later.
    return successResponse({ message: 'Logged out' }, 200, 'Logged out successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

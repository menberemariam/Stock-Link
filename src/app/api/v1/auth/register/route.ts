import { NextRequest } from 'next/server'
import { registerSchema } from '@/features/auth/auth.schema'
import { registerUser } from '@/features/auth/auth.service'
import { checkRateLimit, getClientIp } from '@/features/auth/rate-limit'
import { handleApiError } from '@/lib/api-error'
import { successResponse } from '@/lib/api-response'
import { validateBody } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request as unknown as Request)
    const rl = checkRateLimit(`register:${ip}`, 50, 60 * 60 * 1000)
    if (!rl.allowed) {
      return new Response(JSON.stringify({ success: false, message: 'Too many requests' }), {
        status: 429,
        headers: { 'Retry-After': String(rl.retryAfter), 'Content-Type': 'application/json' },
      })
    }

    const validation = await validateBody(request, registerSchema)
    if (validation.error) return validation.error

    if (!validation.data) return validation.error as Response
    const user = await registerUser(validation.data)
    return successResponse({ user }, 201, 'User registered successfully')
  } catch (error) {
    return handleApiError(error)
  }
}

import { NextRequest } from 'next/server'
import { loginSchema } from '@/features/auth/auth.schema'
import { loginUser } from '@/features/auth/auth.service'
import { checkRateLimit, getClientIp } from '@/features/auth/rate-limit'
import { handleApiError } from '@/lib/api-error'
import { successResponse } from '@/lib/api-response'
import { validateBody } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request as unknown as Request)
    const rl = checkRateLimit(`login:${ip}`, 50, 15 * 60 * 1000)
    if (!rl.allowed) {
      return new Response(JSON.stringify({ success: false, message: 'Too many requests' }), {
        status: 429,
        headers: { 'Retry-After': String(rl.retryAfter), 'Content-Type': 'application/json' },
      })
    }

    const validation = await validateBody(request, loginSchema)
    if (validation.error) return validation.error

    if (!validation.data) return validation.error as Response
    const rlEmail = checkRateLimit(`login:email:${validation.data.email}`, 50, 15 * 60 * 1000)
    if (!rlEmail.allowed) {
      return new Response(JSON.stringify({ success: false, message: 'Too many requests' }), {
        status: 429,
        headers: { 'Retry-After': String(rlEmail.retryAfter), 'Content-Type': 'application/json' },
      })
    }

    const result = await loginUser(validation.data)
    return successResponse(result, 200, 'Login successful')
  } catch (error) {
    return handleApiError(error)
  }
}

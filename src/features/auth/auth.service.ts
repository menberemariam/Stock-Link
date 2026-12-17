import { connectDB } from '@/lib/mongodb'
import { User } from '@/models/User'
import { hashPassword, verifyPassword } from './password'
import type { RegisterInput, LoginInput, SafeUser } from './auth.schema'
import { encode } from 'next-auth/jwt'
import { ApiError } from '@/lib/api-error'

const AUTH_SECRET = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET ?? 'development-secret-change-me'

function toSafeUser(user: any): SafeUser {
  return {
    id: String(user._id ?? user.id),
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  }
}

export async function registerUser(input: RegisterInput): Promise<SafeUser> {
  await connectDB()

  const orConditions: any[] = [{ email: input.email }]
  if (input.phone) orConditions.push({ phone: input.phone })
  const existing = await User.findOne({ $or: orConditions }).lean()

  if (existing) {
    throw new ApiError('A user with these details already exists', 409, 'CONFLICT')
  }

  const passwordHash = await hashPassword(input.password)

  const user = await User.create({
    name: input.name,
    email: input.email,
    phone: input.phone ?? null,
    passwordHash,
    role: 'customer',
    status: 'ACTIVE',
  })

  return toSafeUser(user)
}

export async function loginUser(input: LoginInput): Promise<{ user: SafeUser; accessToken: string }> {
  await connectDB()

  const user = await User.findOne({ email: input.email }).select('+passwordHash').lean()
  if (!user) {
    throw new ApiError('Invalid email or password', 401, 'UNAUTHORIZED')
  }

  const valid = await verifyPassword(input.password, (user as any).passwordHash)
  if (!valid) {
    throw new ApiError('Invalid email or password', 401, 'UNAUTHORIZED')
  }

  if ((user as any).status === 'SUSPENDED') {
    throw new ApiError('Account is suspended', 403, 'FORBIDDEN')
  }

  const accessToken = await encode({
    token: {
      id: String((user as any)._id),
      role: (user as any).role,
      email: (user as any).email,
      name: (user as any).name,
    },
    secret: AUTH_SECRET,
    maxAge: 60 * 60 * 24,
  })

  return {
    user: toSafeUser(user),
    accessToken,
  }
}

export async function getCurrentUser(userId: string): Promise<SafeUser> {
  await connectDB()

  const user = await User.findById(userId).lean()
  if (!user || (user as any).deletedAt) {
    throw new ApiError('Authentication required', 401, 'UNAUTHORIZED')
  }

  if ((user as any).status === 'SUSPENDED') {
    throw new ApiError('Account is suspended', 403, 'FORBIDDEN')
  }

  return toSafeUser(user)
}

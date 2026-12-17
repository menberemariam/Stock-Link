import { z } from 'zod'

export const createBusinessSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.string().trim().min(1).max(50).optional(),
  description: z.string().trim().max(500).optional(),
  visibility: z.enum(['public', 'private']).optional(),
}).strict()

export const updateBusinessSchema = createBusinessSchema.partial()

export const inviteMemberSchema = z.object({
  userId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  email: z.string().trim().email().optional(),
  role: z.enum(['owner', 'manager', 'seller', 'delivery']).default('seller'),
}).refine((d) => d.userId || d.email, { message: 'userId or email is required' })

export const updateMemberSchema = z.object({
  role: z.enum(['owner', 'manager', 'seller', 'delivery']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'REMOVED']).optional(),
  permissions: z.array(z.string()).optional(),
}).strict()

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>

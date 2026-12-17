import { z } from 'zod'

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().regex(/^\+?[1-9]\d{6,14}$/).optional(),
}).strict()

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>

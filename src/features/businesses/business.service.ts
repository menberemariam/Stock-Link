import { connectDB } from '@/lib/mongodb'
import { Business } from '@/models/Business'
import { BusinessMember } from '@/models/BusinessMember'
import { User } from '@/models/User'
import { ApiError } from '@/lib/api-error'
import { ownerCapabilities, managerCapabilities } from '@/lib/permissions'
import type { CreateBusinessInput, UpdateBusinessInput, InviteMemberInput, UpdateMemberInput } from './business.schema'

async function getActiveMembership(businessId: string, userId: string) {
  await connectDB()
  const member: any = await BusinessMember.findOne({ businessId, userId, status: 'ACTIVE' }).lean()
  if (!member) throw new ApiError('You do not have access to this business', 403, 'FORBIDDEN')
  return member
}

function toBusinessDto(b: any) {
  return {
    id: String(b._id),
    name: b.name,
    type: b.type ?? null,
    description: b.description ?? null,
    ownerId: String(b.ownerId),
    visibility: b.visibility ?? 'private',
    verificationStatus: b.verificationStatus ?? 'PENDING',
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  }
}

function toMemberDto(m: any) {
  return {
    id: String(m._id),
    businessId: String(m.businessId),
    userId: String(m.userId),
    role: m.role,
    status: m.status,
    permissions: m.permissions || [],
    createdAt: m.createdAt,
  }
}

export async function createBusiness(userId: string, input: CreateBusinessInput) {
  await connectDB()
  const business: any = await Business.create({
    name: input.name,
    type: input.type,
    description: input.description,
    ownerId: userId,
    visibility: input.visibility ?? 'private',
    verificationStatus: 'PENDING',
  })

  await BusinessMember.create({
    businessId: business._id,
    userId,
    role: 'owner',
    permissions: ownerCapabilities(),
    status: 'ACTIVE',
  })

  return toBusinessDto(business)
}

export async function listBusinessesForUser(userId: string) {
  await connectDB()
  const memberships: any[] = await BusinessMember.find({ userId, status: 'ACTIVE' }).lean()
  const businessIds = memberships.map((m) => m.businessId)
  const businesses: any[] = await Business.find({ _id: { $in: businessIds }, deletedAt: null } as any).lean()
  const memberByBusiness = new Map(memberships.map((m) => [String(m.businessId), m]))
  return businesses.map((b) => ({
    ...toBusinessDto(b),
    role: memberByBusiness.get(String(b._id))?.role,
    permissions: memberByBusiness.get(String(b._id))?.permissions || [],
  }))
}

export async function getBusiness(userId: string, businessId: string) {
  await getActiveMembership(businessId, userId)
  await connectDB()
  const business: any = await Business.findById(businessId).lean()
  if (!business || business.deletedAt) throw new ApiError('Business not found', 404, 'NOT_FOUND')
  return toBusinessDto(business)
}

export async function updateBusiness(userId: string, businessId: string, input: UpdateBusinessInput) {
  const member: any = await getActiveMembership(businessId, userId)
  if (!member.permissions.includes('business.update')) {
    throw new ApiError('Permission business.update is required', 403, 'FORBIDDEN')
  }
  await connectDB()
  const business: any = await Business.findById(businessId)
  if (!business || business.deletedAt) throw new ApiError('Business not found', 404, 'NOT_FOUND')

  if (input.name !== undefined) business.name = input.name
  if (input.type !== undefined) business.type = input.type
  if (input.description !== undefined) business.description = input.description
  if (input.visibility !== undefined) business.visibility = input.visibility

  await business.save()
  return toBusinessDto(business)
}

export async function listMembers(userId: string, businessId: string) {
  await getActiveMembership(businessId, userId)
  await connectDB()
  const members: any[] = await BusinessMember.find({ businessId, status: { $ne: 'REMOVED' } }).lean()
  return members.map(toMemberDto)
}

export async function inviteMember(userId: string, businessId: string, input: InviteMemberInput) {
  const member: any = await getActiveMembership(businessId, userId)
  if (!member.permissions.includes('members.manage')) {
    throw new ApiError('Permission members.manage is required', 403, 'FORBIDDEN')
  }

  await connectDB()

  let targetUserId = input.userId
  if (!targetUserId && input.email) {
    const user: any = await User.findOne({ email: input.email.toLowerCase() } as any).lean()
    if (!user) throw new ApiError('User not found', 404, 'NOT_FOUND')
    targetUserId = String(user._id)
  }

  const existing = await BusinessMember.findOne({ businessId, userId: targetUserId }).lean()
  if (existing) throw new ApiError('Member already exists', 409, 'CONFLICT')

  const permissions = input.role === 'owner' ? ownerCapabilities() : input.role === 'manager' ? managerCapabilities() : ['inventory.read']

  const newMember: any = await BusinessMember.create({
    businessId,
    userId: targetUserId,
    role: input.role,
    permissions,
    status: 'ACTIVE',
    invitedBy: userId,
  })

  return toMemberDto(newMember)
}

async function countActiveOwners(businessId: string): Promise<number> {
  await connectDB()
  return BusinessMember.countDocuments({ businessId, role: 'owner', status: 'ACTIVE' })
}

export async function updateMember(userId: string, businessId: string, memberId: string, input: UpdateMemberInput) {
  const actor: any = await getActiveMembership(businessId, userId)
  if (!actor.permissions.includes('members.manage')) {
    throw new ApiError('Permission members.manage is required', 403, 'FORBIDDEN')
  }

  await connectDB()
  const target: any = await BusinessMember.findById(memberId)
  if (!target || String(target.businessId) !== businessId) throw new ApiError('Member not found', 404, 'NOT_FOUND')

  // Protect last owner
  if (target.role === 'owner' && target.status === 'ACTIVE') {
    const changingRole = input.role && input.role !== 'owner'
    const removing = input.status === 'REMOVED' || input.status === 'SUSPENDED'
    if (changingRole || removing) {
      const owners = await countActiveOwners(businessId)
      if (owners <= 1) throw new ApiError('Cannot remove or demote the last active owner', 409, 'CONFLICT')
    }
  }

  if (input.role !== undefined) target.role = input.role
  if (input.status !== undefined) target.status = input.status
  if (input.permissions !== undefined) target.permissions = input.permissions

  await target.save()
  return toMemberDto(target)
}

export async function removeMember(userId: string, businessId: string, memberId: string) {
  return updateMember(userId, businessId, memberId, { status: 'REMOVED' })
}

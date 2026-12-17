import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IBusinessMember extends Document {
  businessId: any
  userId: any
  role: string
  permissions: string[]
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REMOVED'
  invitedBy?: any
  createdAt: Date
  updatedAt: Date
}

const BusinessMemberSchema = new Schema<IBusinessMember>(
  {
    businessId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    role: { type: String, required: true },
    permissions: { type: [String], default: [] },
    status: { type: String, enum: ['INVITED', 'ACTIVE', 'SUSPENDED', 'REMOVED'], default: 'ACTIVE' },
    invitedBy: { type: Schema.Types.ObjectId, default: null },
  },
  { timestamps: true }
)

BusinessMemberSchema.index({ businessId: 1, userId: 1 }, { unique: true })

export const BusinessMember: Model<IBusinessMember> =
  (mongoose.models.BusinessMember as Model<IBusinessMember>) ||
  mongoose.model<IBusinessMember>('BusinessMember', BusinessMemberSchema)

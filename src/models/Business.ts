import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IBusiness extends Document {
  name: string
  type?: string
  description?: string
  ownerId: any
  logo?: string | null
  publicContacts?: any
  address?: any
  visibility?: string
  verificationStatus: string
  deletedAt?: Date | null
  createdAt: Date
  updatedAt: Date
}

const BusinessSchema = new Schema<IBusiness>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, default: null, trim: true },
    description: { type: String, default: null },
    ownerId: { type: Schema.Types.ObjectId, required: true },
    logo: { type: String, default: null },
    publicContacts: { type: Schema.Types.Mixed, default: null },
    address: { type: Schema.Types.Mixed, default: null },
    visibility: { type: String, default: 'private' },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED', 'INACTIVE'],
      default: 'PENDING',
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

export const Business: Model<IBusiness> =
  (mongoose.models.Business as Model<IBusiness>) || mongoose.model<IBusiness>('Business', BusinessSchema)

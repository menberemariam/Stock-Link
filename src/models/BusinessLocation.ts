import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IBusinessLocation extends Document {
  businessId: any
  name: string
  address: string
  phone: string
  city?: string
  country?: string
  createdAt: Date
  updatedAt: Date
}

const BusinessLocationSchema = new Schema<IBusinessLocation>(
  {
    businessId: { type: Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    city: { type: String, default: null },
    country: { type: String, default: null },
  },
  { timestamps: true }
)

export const BusinessLocation: Model<IBusinessLocation> =
  (mongoose.models.BusinessLocation as Model<IBusinessLocation>) ||
  mongoose.model<IBusinessLocation>('BusinessLocation', BusinessLocationSchema)

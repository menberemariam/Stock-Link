import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IProduct extends Document {
  name: string
  description?: string
  price: number
  images: string[]
  categoryId: any
  businessId: any
  sku?: string
  barcode?: string
  deletedAt?: Date | null
  createdAt: Date
  updatedAt: Date
}

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: null },
    price: { type: Number, required: true },
    images: { type: [String], default: [] },
    categoryId: { type: Schema.Types.ObjectId, required: true },
    businessId: { type: Schema.Types.ObjectId, required: true },
    sku: { type: String, default: null },
    barcode: { type: String, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

export const Product: Model<IProduct> =
  (mongoose.models.Product as Model<IProduct>) || mongoose.model<IProduct>('Product', ProductSchema)

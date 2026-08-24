import mongoose, { Schema, Document } from 'mongoose';

export interface IProperty extends Document {
  name: string;
  address: string;
  propertyType: 'Apartment' | 'Villa' | 'PG' | 'Commercial' | 'Independent House';
  totalRooms: number;
  owner: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const propertySchema = new Schema<IProperty>(
  {
    name: {
      type: String,
      required: [true, 'Property name is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Property address is required'],
      trim: true,
    },
    propertyType: {
      type: String,
      enum: ['Apartment', 'Villa', 'PG', 'Commercial', 'Independent House'],
      default: 'Apartment',
    },
    totalRooms: {
      type: Number,
      required: [true, 'Total rooms is required'],
      min: [1, 'Total rooms must be at least 1'],
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Property = mongoose.model<IProperty>('Property', propertySchema);

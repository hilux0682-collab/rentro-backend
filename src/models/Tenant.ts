import mongoose, { Schema, Document } from 'mongoose';

export interface ITenant extends Document {
  name: string;
  mobileNumber: string;
  aadhaarNumber: string;
  property: mongoose.Types.ObjectId;
  roomNumber: string;
  monthlyRent: number;
  deposit: number;
  moveInDate: Date;
  status: 'Active' | 'Inactive' | 'Moved Out';
  owner: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const tenantSchema = new Schema<ITenant>(
  {
    name: {
      type: String,
      required: [true, 'Tenant name is required'],
      trim: true,
    },
    mobileNumber: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      index: true,
    },
    aadhaarNumber: {
      type: String,
      required: [true, 'Aadhaar number is required'],
      trim: true,
    },
    property: {
      type: Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property is required'],
    },
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true,
    },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required'],
      min: [0, 'Monthly rent cannot be negative'],
    },
    deposit: {
      type: Number,
      required: [true, 'Deposit is required'],
      default: 0,
    },
    moveInDate: {
      type: Date,
      required: [true, 'Move in date is required'],
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Moved Out'],
      default: 'Active',
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

export const Tenant = mongoose.model<ITenant>('Tenant', tenantSchema);

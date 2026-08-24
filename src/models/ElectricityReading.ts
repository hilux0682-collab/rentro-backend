import mongoose, { Schema, Document } from 'mongoose';

export interface IElectricityReading extends Document {
  tenant: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  month: string; // e.g. "2026-08"
  previousReading: number;
  currentReading: number;
  unitsConsumed: number;
  ratePerUnit: number;
  totalBill: number;
  createdAt: Date;
  updatedAt: Date;
}

const electricityReadingSchema = new Schema<IElectricityReading>(
  {
    tenant: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
    },
    property: {
      type: Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    month: {
      type: String,
      required: true,
      trim: true,
    },
    previousReading: {
      type: Number,
      required: true,
      min: 0,
    },
    currentReading: {
      type: Number,
      required: true,
      min: 0,
    },
    unitsConsumed: {
      type: Number,
      required: true,
      min: 0,
    },
    ratePerUnit: {
      type: Number,
      required: true,
      min: 0,
    },
    totalBill: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Unique index per tenant per month
electricityReadingSchema.index({ tenant: 1, month: 1 }, { unique: true });

export const ElectricityReading = mongoose.model<IElectricityReading>('ElectricityReading', electricityReadingSchema);

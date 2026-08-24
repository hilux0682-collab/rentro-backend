import mongoose, { Schema, Document } from 'mongoose';

export interface IRentEntry extends Document {
  tenant: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  month: string; // e.g. "2026-08"
  rentAmount: number;
  electricityBill: number;
  totalAmount: number;
  dueDate: Date;
  status: 'Paid' | 'Pending' | 'Partial';
  paidAmount: number;
  paymentDate?: Date;
  paymentMethod?: 'UPI' | 'Bank Transfer' | 'Cash' | 'Cheque' | 'Card';
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const rentEntrySchema = new Schema<IRentEntry>(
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
    rentAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    electricityBill: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['Paid', 'Pending', 'Partial'],
      default: 'Pending',
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentDate: {
      type: Date,
    },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'Bank Transfer', 'Cash', 'Cheque', 'Card'],
    },
    remarks: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for tenant and month
rentEntrySchema.index({ tenant: 1, month: 1 }, { unique: true });

export const RentEntry = mongoose.model<IRentEntry>('RentEntry', rentEntrySchema);

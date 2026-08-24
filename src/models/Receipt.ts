import mongoose, { Schema, Document } from 'mongoose';

export interface IReceipt extends Document {
  receiptNumber: string;
  rentEntry: mongoose.Types.ObjectId;
  tenant: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  roomNumber: string;
  month: string;
  amount: number;
  paymentMethod: string;
  paymentDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const receiptSchema = new Schema<IReceipt>(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    rentEntry: {
      type: Schema.Types.ObjectId,
      ref: 'RentEntry',
      required: true,
    },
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
    roomNumber: {
      type: String,
      required: true,
    },
    month: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    paymentMethod: {
      type: String,
      required: true,
    },
    paymentDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export const Receipt = mongoose.model<IReceipt>('Receipt', receiptSchema);

import mongoose, { Document, Schema } from 'mongoose';

export type AdvancedOrderSide = 'BUY' | 'SELL';
export type AdvancedOrderType = 'MARKET' | 'LIMIT' | 'STOP_LOSS' | 'TRAILING_STOP';
export type AdvancedOrderStatus = 'OPEN' | 'TRIGGERED' | 'COMPLETED' | 'CANCELLED' | 'REJECTED' | 'EXPIRED';

export interface IAdvancedOrder extends Document {
  userId: mongoose.Types.ObjectId;
  symbol: string;
  companyName: string;
  side: AdvancedOrderSide;
  orderType: AdvancedOrderType;
  status: AdvancedOrderStatus;
  quantity: number;
  remainingQuantity: number;
  limitPrice?: number;
  stopPrice?: number;
  trailPercent?: number;
  trailPrice?: number;
  peakPrice?: number;
  partialClosePercent?: number;
  maxSlippageBps: number;
  triggeredAt?: Date;
  executedPrice?: number;
  riskFlags: string[];
  notes?: string;
}

const AdvancedOrderSchema = new Schema<IAdvancedOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    symbol: { type: String, required: true, uppercase: true },
    companyName: { type: String, required: true },
    side: { type: String, enum: ['BUY', 'SELL'], required: true },
    orderType: { type: String, enum: ['MARKET', 'LIMIT', 'STOP_LOSS', 'TRAILING_STOP'], required: true },
    status: {
      type: String,
      enum: ['OPEN', 'TRIGGERED', 'COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'],
      default: 'OPEN'
    },
    quantity: { type: Number, required: true, min: 1 },
    remainingQuantity: { type: Number, required: true, min: 0 },
    limitPrice: { type: Number },
    stopPrice: { type: Number },
    trailPercent: { type: Number },
    trailPrice: { type: Number },
    peakPrice: { type: Number },
    partialClosePercent: { type: Number, min: 0, max: 100 },
    maxSlippageBps: { type: Number, default: 20 },
    triggeredAt: { type: Date },
    executedPrice: { type: Number },
    riskFlags: { type: [String], default: [] },
    notes: { type: String }
  },
  { timestamps: true }
);

AdvancedOrderSchema.index({ userId: 1, status: 1, createdAt: -1 });
AdvancedOrderSchema.index({ symbol: 1, status: 1 });

export default mongoose.model<IAdvancedOrder>('AdvancedOrder', AdvancedOrderSchema);

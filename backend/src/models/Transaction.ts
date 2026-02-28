import mongoose, { Document, Schema } from 'mongoose';

export type TransactionType = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT';
export type TransactionStatus = 'COMPLETED' | 'PENDING' | 'FAILED' | 'CANCELLED';

export interface ITransaction extends Document {
  userId: mongoose.Types.ObjectId;
  symbol: string;
  companyName: string;
  type: TransactionType;
  orderType: OrderType;
  quantity: number;
  price: number;
  totalAmount: number;
  charges: number;
  netAmount: number;
  status: TransactionStatus;
  balanceBefore: number;
  balanceAfter: number;
  profitLoss?: number;
  slippageBps?: number;
  parentOrderId?: string;
  triggerType?: string;
  strategyTag?: string;
  executedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    symbol: { type: String, required: true, uppercase: true },
    companyName: { type: String, required: true },
    type: { type: String, enum: ['BUY', 'SELL'], required: true },
    orderType: { type: String, enum: ['MARKET', 'LIMIT'], default: 'MARKET' },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    charges: { type: Number, default: 0 },
    netAmount: { type: Number, required: true },
    status: { type: String, enum: ['COMPLETED', 'PENDING', 'FAILED', 'CANCELLED'], default: 'COMPLETED' },
    balanceBefore: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    profitLoss: { type: Number, default: 0 },
    slippageBps: { type: Number, default: 0 },
    parentOrderId: { type: String },
    triggerType: { type: String },
    strategyTag: { type: String },
    executedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

TransactionSchema.index({ userId: 1, executedAt: -1 });
TransactionSchema.index({ symbol: 1 });
TransactionSchema.index({ type: 1 });

export default mongoose.model<ITransaction>('Transaction', TransactionSchema);

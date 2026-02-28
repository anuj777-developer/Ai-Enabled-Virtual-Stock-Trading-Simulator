import mongoose, { Document, Schema } from 'mongoose';

export interface IPortfolioSnapshot extends Document {
  userId: mongoose.Types.ObjectId;
  totalValue: number;
  totalInvested: number;
  cashBalance: number;
  profitLoss: number;
  profitLossPercent: number;
  snapshotDate: Date;
}

const PortfolioSnapshotSchema = new Schema<IPortfolioSnapshot>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    totalValue: { type: Number, required: true },
    totalInvested: { type: Number, required: true },
    cashBalance: { type: Number, required: true },
    profitLoss: { type: Number, required: true },
    profitLossPercent: { type: Number, required: true },
    snapshotDate: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

PortfolioSnapshotSchema.index({ userId: 1, snapshotDate: -1 });

export default mongoose.model<IPortfolioSnapshot>('PortfolioSnapshot', PortfolioSnapshotSchema);

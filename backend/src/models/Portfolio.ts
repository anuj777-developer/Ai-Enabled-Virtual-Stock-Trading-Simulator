import mongoose, { Document, Schema } from 'mongoose';

export interface IHolding {
  symbol: string;
  companyName: string;
  exchange: string;
  quantity: number;
  averageBuyPrice: number;
  totalInvested: number;
  currentPrice: number;
  currentValue: number;
  profitLoss: number;
  profitLossPercent: number;
  sector: string;
  logoUrl: string;
  lastUpdated: Date;
}

export interface IPortfolio extends Document {
  userId: mongoose.Types.ObjectId;
  holdings: IHolding[];
  totalInvestedValue: number;
  totalCurrentValue: number;
  totalProfitLoss: number;
  totalProfitLossPercent: number;
}

const HoldingSchema = new Schema<IHolding>({
  symbol: { type: String, required: true, uppercase: true },
  companyName: { type: String, required: true },
  exchange: { type: String, default: 'NSE' },
  quantity: { type: Number, required: true, min: 0 },
  averageBuyPrice: { type: Number, required: true },
  totalInvested: { type: Number, required: true },
  currentPrice: { type: Number, default: 0 },
  currentValue: { type: Number, default: 0 },
  profitLoss: { type: Number, default: 0 },
  profitLossPercent: { type: Number, default: 0 },
  sector: { type: String, default: 'Unknown' },
  logoUrl: { type: String, default: '' },
  lastUpdated: { type: Date, default: Date.now }
});

const PortfolioSchema = new Schema<IPortfolio>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    holdings: [HoldingSchema],
    totalInvestedValue: { type: Number, default: 0 },
    totalCurrentValue: { type: Number, default: 0 },
    totalProfitLoss: { type: Number, default: 0 },
    totalProfitLossPercent: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model<IPortfolio>('Portfolio', PortfolioSchema);

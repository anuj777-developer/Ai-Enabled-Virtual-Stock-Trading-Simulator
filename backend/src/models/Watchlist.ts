import mongoose, { Document, Schema } from 'mongoose';

export interface IWatchlistItem {
  symbol: string;
  companyName: string;
  exchange: string;
  sector: string;
  addedAt: Date;
  alertPrice?: number;
  notes?: string;
  lastAlertState?: 'ABOVE' | 'BELOW';
  lastAlertTriggeredAt?: Date;
  lastAlertTriggeredPrice?: number;
}

export interface IWatchlist extends Document {
  userId: mongoose.Types.ObjectId;
  stocks: IWatchlistItem[];
}

const WatchlistItemSchema = new Schema<IWatchlistItem>({
  symbol: { type: String, required: true, uppercase: true },
  companyName: { type: String, required: true },
  exchange: { type: String, default: 'NSE' },
  sector: { type: String, default: 'Unknown' },
  addedAt: { type: Date, default: Date.now },
  alertPrice: { type: Number },
  notes: { type: String },
  lastAlertState: { type: String, enum: ['ABOVE', 'BELOW'] },
  lastAlertTriggeredAt: { type: Date },
  lastAlertTriggeredPrice: { type: Number }
});

const WatchlistSchema = new Schema<IWatchlist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    stocks: [WatchlistItemSchema]
  },
  { timestamps: true }
);

export default mongoose.model<IWatchlist>('Watchlist', WatchlistSchema);

import mongoose, { Document, Schema } from 'mongoose';

export type RankTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';

export interface IGamificationProfile extends Document {
  userId: mongoose.Types.ObjectId;
  xp: number;
  level: number;
  rankTier: RankTier;
  achievements: string[];
  weeklyXp: number;
  totalTrades: number;
  winningTrades: number;
  streakDays: number;
  lastWeeklyResetAt: Date;
}

const GamificationProfileSchema = new Schema<IGamificationProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    rankTier: { type: String, enum: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'], default: 'BRONZE' },
    achievements: { type: [String], default: [] },
    weeklyXp: { type: Number, default: 0 },
    totalTrades: { type: Number, default: 0 },
    winningTrades: { type: Number, default: 0 },
    streakDays: { type: Number, default: 0 },
    lastWeeklyResetAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export default mongoose.model<IGamificationProfile>('GamificationProfile', GamificationProfileSchema);

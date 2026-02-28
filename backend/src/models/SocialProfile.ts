import mongoose, { Document, Schema } from 'mongoose';

export interface ISocialProfile extends Document {
  userId: mongoose.Types.ObjectId;
  following: mongoose.Types.ObjectId[];
  followerCount: number;
  isPublicPortfolio: boolean;
  copyTradeCount: number;
  reputationScore: number;
}

const SocialProfileSchema = new Schema<ISocialProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    followerCount: { type: Number, default: 0 },
    isPublicPortfolio: { type: Boolean, default: true },
    copyTradeCount: { type: Number, default: 0 },
    reputationScore: { type: Number, default: 50 }
  },
  { timestamps: true }
);

SocialProfileSchema.index({ userId: 1 });

export default mongoose.model<ISocialProfile>('SocialProfile', SocialProfileSchema);

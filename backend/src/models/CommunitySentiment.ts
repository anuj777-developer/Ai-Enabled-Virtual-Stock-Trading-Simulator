import mongoose, { Document, Schema } from 'mongoose';

export type SentimentVote = 'BULLISH' | 'BEARISH';

export interface ICommunitySentimentVote {
  userId: mongoose.Types.ObjectId;
  vote: SentimentVote;
  updatedAt: Date;
}

export interface ICommunitySentiment extends Document {
  symbol: string;
  upVotes: number;
  downVotes: number;
  voters: ICommunitySentimentVote[];
}

const VoteSchema = new Schema<ICommunitySentimentVote>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  vote: { type: String, enum: ['BULLISH', 'BEARISH'], required: true },
  updatedAt: { type: Date, default: Date.now }
}, { _id: false });

const CommunitySentimentSchema = new Schema<ICommunitySentiment>(
  {
    symbol: { type: String, required: true, unique: true, uppercase: true },
    upVotes: { type: Number, default: 0 },
    downVotes: { type: Number, default: 0 },
    voters: { type: [VoteSchema], default: [] }
  },
  { timestamps: true }
);

export default mongoose.model<ICommunitySentiment>('CommunitySentiment', CommunitySentimentSchema);

import { Request, Response } from 'express';
import { socialService } from '../services/modules/socialService';
import User from '../models/User';
import SocialProfile from '../models/SocialProfile';

export const getDiscoverTraders = async (_req: Request, res: Response): Promise<void> => {
  const profiles = await SocialProfile.find({}).sort({ followerCount: -1, reputationScore: -1 }).limit(20);
  const users = await User.find({ _id: { $in: profiles.map((p) => p.userId) } }).select('name email');
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const data = profiles.map((p) => ({
    userId: p.userId,
    name: userMap.get(String(p.userId))?.name || 'Trader',
    followerCount: p.followerCount,
    reputationScore: p.reputationScore,
    copyTradeCount: p.copyTradeCount
  }));

  res.json({ success: true, data });
};

export const followTrader = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.user?._id || '');
    const profile = await socialService.followTrader(userId, String(req.params.traderId));
    res.json({ success: true, message: 'Following trader', data: profile });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || 'Unable to follow trader' });
  }
};

export const unfollowTrader = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.user?._id || '');
    const profile = await socialService.unfollowTrader(userId, String(req.params.traderId));
    res.json({ success: true, message: 'Unfollowed trader', data: profile });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || 'Unable to unfollow trader' });
  }
};

export const setPublicPortfolio = async (req: Request, res: Response): Promise<void> => {
  const userId = String(req.user?._id || '');
  const enabled = Boolean(req.body.enabled);
  const profile = await socialService.setPublicPortfolio(userId, enabled);
  res.json({ success: true, message: 'Public portfolio preference updated', data: profile });
};

export const getPublicPortfolio = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = await socialService.getPublicPortfolio(String(req.params.userId));
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message || 'Unable to fetch public portfolio' });
  }
};

export const copyTrade = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.user?._id || '');
    const result = await socialService.copyTrade(
      userId,
      String(req.body.leaderId),
      String(req.body.symbol || '').toUpperCase(),
      Number(req.body.quantity || 1)
    );
    res.json({ success: true, message: 'Copy trade executed', data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || 'Copy trade failed' });
  }
};

export const voteSentiment = async (req: Request, res: Response): Promise<void> => {
  const userId = String(req.user?._id || '');
  const symbol = String(req.params.symbol || '').toUpperCase();
  const vote = req.body.vote === 'BEARISH' ? 'BEARISH' : 'BULLISH';

  const data = await socialService.voteSentiment(userId, symbol, vote);
  res.json({ success: true, data });
};

export const getSentiment = async (req: Request, res: Response): Promise<void> => {
  const symbol = String(req.params.symbol || '').toUpperCase();
  const data = await socialService.getSentiment(symbol);
  res.json({ success: true, data });
};

import { Request, Response } from 'express';
import { gamificationService } from '../services/modules/gamificationService';

export const getGamificationProfile = async (req: Request, res: Response): Promise<void> => {
  const userId = String(req.user?._id || '');
  const profile = await gamificationService.getOrCreate(userId);
  res.json({ success: true, data: profile });
};

export const getAchievements = async (req: Request, res: Response): Promise<void> => {
  const userId = String(req.user?._id || '');
  const profile = await gamificationService.getOrCreate(userId);
  res.json({ success: true, data: { achievements: profile.achievements } });
};

export const getWeeklyLeaderboard = async (_req: Request, res: Response): Promise<void> => {
  const rows = await gamificationService.getWeeklyLeaderboard(50);
  const data = rows.map((r: any, i) => ({
    rank: i + 1,
    userId: r.userId?._id,
    name: r.userId?.name || 'Trader',
    weeklyXp: r.weeklyXp,
    level: r.level,
    rankTier: r.rankTier
  }));

  res.json({ success: true, data });
};

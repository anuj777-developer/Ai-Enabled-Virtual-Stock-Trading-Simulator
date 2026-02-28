import { Request, Response } from 'express';
import { analyticsService } from '../services/modules/analyticsService';

export const getPortfolioAnalytics = async (req: Request, res: Response): Promise<void> => {
  const userId = String(req.user?._id || '');
  const analytics = await analyticsService.getPortfolioAnalytics(userId);
  res.json({ success: true, data: analytics });
};

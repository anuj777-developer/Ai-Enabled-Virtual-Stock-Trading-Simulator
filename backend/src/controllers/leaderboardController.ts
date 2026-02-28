import { Request, Response } from 'express';
import User from '../models/User';
import Portfolio from '../models/Portfolio';

export const getLeaderboard = async (_req: Request, res: Response): Promise<void> => {
  const users = await User.find({ isActive: true }).select('name virtualBalance initialBalance totalInvested').lean();
  const portfolios = await Portfolio.find({ userId: { $in: users.map((u) => u._id) } }).lean();
  const pMap = new Map(portfolios.map((p) => [String(p.userId), p]));

  const data = users.map((u) => {
    const p = pMap.get(String(u._id));
    const currentHoldingsValue = p?.totalCurrentValue || 0;
    const totalValue = u.virtualBalance + currentHoldingsValue;
    const profitLoss = totalValue - u.initialBalance;
    const returnPercent = (profitLoss / u.initialBalance) * 100;

    return {
      userId: String(u._id),
      name: u.name,
      totalValue,
      profitLoss,
      returnPercent
    };
  }).sort((a, b) => b.returnPercent - a.returnPercent);

  res.json({ success: true, data });
};

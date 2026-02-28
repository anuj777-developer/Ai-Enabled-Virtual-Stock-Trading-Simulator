import { Request, Response } from 'express';
import Portfolio from '../models/Portfolio';
import PortfolioSnapshot from '../models/PortfolioSnapshot';
import User from '../models/User';
import { stockService } from '../services/stockService';

export const getPortfolio = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  const user = await User.findById(userId);
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  let portfolio = await Portfolio.findOne({ userId });

  if (!portfolio) {
    portfolio = await Portfolio.create({ userId, holdings: [] });
  }

  if (portfolio.holdings.length > 0) {
    const quotes = await stockService.getMultipleQuotes(portfolio.holdings.map((h) => h.symbol));
    const qMap = new Map(quotes.map((q) => [q.symbol, q]));

    portfolio.holdings = portfolio.holdings.map((h) => {
      const q = qMap.get(h.symbol);
      if (!q) return h;
      const currentValue = h.quantity * q.price;
      const profitLoss = currentValue - h.totalInvested;
      const profitLossPercent = h.totalInvested > 0 ? (profitLoss / h.totalInvested) * 100 : 0;
      return {
        ...h,
        currentPrice: q.price,
        currentValue,
        profitLoss,
        profitLossPercent,
        lastUpdated: new Date()
      };
    }) as any;

    portfolio.totalInvestedValue = portfolio.holdings.reduce((sum, h) => sum + h.totalInvested, 0);
    portfolio.totalCurrentValue = portfolio.holdings.reduce((sum, h) => sum + h.currentValue, 0);
    portfolio.totalProfitLoss = portfolio.totalCurrentValue - portfolio.totalInvestedValue;
    portfolio.totalProfitLossPercent = portfolio.totalInvestedValue > 0
      ? (portfolio.totalProfitLoss / portfolio.totalInvestedValue) * 100
      : 0;

    await portfolio.save();
  }

  const netWorth = user.virtualBalance + portfolio.totalCurrentValue;
  const overallProfitLoss = netWorth - user.initialBalance;
  const overallProfitLossPercent = user.initialBalance > 0
    ? (overallProfitLoss / user.initialBalance) * 100
    : 0;

  const response = {
    ...portfolio.toObject(),
    cashBalance: user.virtualBalance,
    netWorth,
    initialBalance: user.initialBalance,
    overallProfitLoss,
    overallProfitLossPercent
  };

  res.json({ success: true, data: response });
};

export const getPortfolioHistory = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  const history = await PortfolioSnapshot.find({ userId }).sort({ snapshotDate: 1 }).limit(200);
  res.json({ success: true, data: history });
};

export const getPortfolioSummary = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  const user = await User.findById(userId);
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  const portfolio = await Portfolio.findOne({ userId });
  if (!portfolio) {
    res.json({
      success: true,
      data: {
        holdingsCount: 0,
        totalCurrentValue: 0,
        totalInvestedValue: 0,
        totalProfitLoss: 0,
        totalProfitLossPercent: 0,
        cashBalance: user.virtualBalance,
        netWorth: user.virtualBalance,
        initialBalance: user.initialBalance,
        overallProfitLoss: user.virtualBalance - user.initialBalance,
        overallProfitLossPercent: user.initialBalance > 0
          ? ((user.virtualBalance - user.initialBalance) / user.initialBalance) * 100
          : 0
      }
    });
    return;
  }

  const netWorth = user.virtualBalance + portfolio.totalCurrentValue;
  const overallProfitLoss = netWorth - user.initialBalance;
  const overallProfitLossPercent = user.initialBalance > 0
    ? (overallProfitLoss / user.initialBalance) * 100
    : 0;

  res.json({
    success: true,
    data: {
      holdingsCount: portfolio.holdings.length,
      totalCurrentValue: portfolio.totalCurrentValue,
      totalInvestedValue: portfolio.totalInvestedValue,
      totalProfitLoss: portfolio.totalProfitLoss,
      totalProfitLossPercent: portfolio.totalProfitLossPercent,
      cashBalance: user.virtualBalance,
      netWorth,
      initialBalance: user.initialBalance,
      overallProfitLoss,
      overallProfitLossPercent
    }
  });
};

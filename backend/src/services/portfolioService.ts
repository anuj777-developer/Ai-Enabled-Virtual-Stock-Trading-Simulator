import Portfolio from '../models/Portfolio';

export const recalcPortfolioTotals = async (userId: string): Promise<void> => {
  const portfolio = await Portfolio.findOne({ userId });
  if (!portfolio) return;

  portfolio.totalInvestedValue = portfolio.holdings.reduce((sum, h) => sum + h.totalInvested, 0);
  portfolio.totalCurrentValue = portfolio.holdings.reduce((sum, h) => sum + h.currentValue, 0);
  portfolio.totalProfitLoss = portfolio.totalCurrentValue - portfolio.totalInvestedValue;
  portfolio.totalProfitLossPercent = portfolio.totalInvestedValue > 0
    ? (portfolio.totalProfitLoss / portfolio.totalInvestedValue) * 100
    : 0;

  await portfolio.save();
};

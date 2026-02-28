import Portfolio from '../../models/Portfolio';
import PortfolioSnapshot from '../../models/PortfolioSnapshot';
import Transaction from '../../models/Transaction';
import User from '../../models/User';
import { getSocket } from '../socketService';
import { stockService } from '../stockService';
import { gamificationService } from './gamificationService';

export type ExecutionSide = 'BUY' | 'SELL';

type ExecuteTradeParams = {
  userId: string;
  symbol: string;
  quantity: number;
  side: ExecutionSide;
  orderType?: 'MARKET' | 'LIMIT';
  executionPrice?: number;
  maxSlippageBps?: number;
  metadata?: {
    parentOrderId?: string;
    triggerType?: string;
    strategyTag?: string;
  };
};

const calcCharges = (totalAmount: number): number => {
  const brokerage = Math.min(totalAmount * 0.0003, 20);
  const stt = totalAmount * 0.001;
  const gst = brokerage * 0.18;
  return brokerage + stt + gst;
};

const applySlippage = (price: number, side: ExecutionSide, maxSlippageBps = 20) => {
  const bps = Math.max(0, maxSlippageBps);
  const slip = (Math.random() * bps) / 10000;
  const signed = side === 'BUY' ? slip : -slip;
  const slipped = price * (1 + signed);
  return { slippageBps: Number((signed * 10000).toFixed(3)), finalPrice: Number(slipped.toFixed(4)) };
};

export class TradeExecutionService {
  async executeTrade(params: ExecuteTradeParams) {
    const symbol = params.symbol.toUpperCase();
    const orderType = params.orderType || 'MARKET';

    const quote = await stockService.getQuote(symbol);
    const basePrice = Number(params.executionPrice || quote.price || 0);
    if (!basePrice || basePrice <= 0) {
      throw new Error('Invalid execution price');
    }

    const { slippageBps, finalPrice } = applySlippage(basePrice, params.side, params.maxSlippageBps);
    const totalAmount = finalPrice * params.quantity;
    const charges = calcCharges(totalAmount);

    const user = await User.findById(params.userId);
    if (!user) throw new Error('User not found');

    let portfolio = await Portfolio.findOne({ userId: params.userId });
    if (!portfolio) {
      portfolio = await Portfolio.create({ userId: params.userId, holdings: [] });
    }

    let realizedPnL = 0;
    const balanceBefore = Number(user.virtualBalance || 0);

    if (params.side === 'BUY') {
      const netAmount = totalAmount + charges;
      if (user.virtualBalance < netAmount) {
        throw new Error(`Insufficient balance. Required: Rs ${netAmount.toFixed(2)}, Available: Rs ${user.virtualBalance.toFixed(2)}`);
      }

      user.virtualBalance -= netAmount;
      user.totalInvested += totalAmount;
      await user.save();

      const idx = portfolio.holdings.findIndex((h) => h.symbol === symbol);
      if (idx >= 0) {
        const existing = portfolio.holdings[idx] as any;
        const newQty = existing.quantity + params.quantity;
        const newInvested = existing.totalInvested + totalAmount;
        const newAvg = newInvested / newQty;
        portfolio.holdings[idx] = {
          ...existing,
          quantity: newQty,
          averageBuyPrice: newAvg,
          totalInvested: newInvested,
          currentPrice: finalPrice,
          currentValue: newQty * finalPrice,
          profitLoss: (finalPrice - newAvg) * newQty,
          profitLossPercent: ((finalPrice - newAvg) / newAvg) * 100,
          lastUpdated: new Date()
        };
      } else {
        portfolio.holdings.push({
          symbol,
          companyName: quote.companyName,
          exchange: quote.exchange,
          quantity: params.quantity,
          averageBuyPrice: finalPrice,
          totalInvested: totalAmount,
          currentPrice: finalPrice,
          currentValue: totalAmount,
          profitLoss: 0,
          profitLossPercent: 0,
          sector: quote.sector,
          logoUrl: quote.logoUrl,
          lastUpdated: new Date()
        } as any);
      }

      await this.recalcPortfolio(portfolio);

      const tx = await Transaction.create({
        userId: params.userId,
        symbol,
        companyName: quote.companyName,
        type: 'BUY',
        orderType,
        quantity: params.quantity,
        price: finalPrice,
        totalAmount,
        charges,
        netAmount,
        status: 'COMPLETED',
        balanceBefore,
        balanceAfter: user.virtualBalance,
        profitLoss: 0,
        slippageBps,
        parentOrderId: params.metadata?.parentOrderId,
        triggerType: params.metadata?.triggerType,
        strategyTag: params.metadata?.strategyTag,
        executedAt: new Date()
      });

      await this.afterTrade(params.userId, user.virtualBalance, portfolio, realizedPnL);
      return { transaction: tx, newBalance: user.virtualBalance, realizedPnL, executedPrice: finalPrice };
    }

    const idx = portfolio.holdings.findIndex((h) => h.symbol === symbol);
    if (idx < 0) throw new Error('Stock not found in portfolio');

    const holding = portfolio.holdings[idx] as any;
    if (holding.quantity < params.quantity) {
      throw new Error(`Insufficient shares. You have ${holding.quantity} shares but trying to sell ${params.quantity}`);
    }

    const netAmount = totalAmount - charges;
    const costBasis = holding.averageBuyPrice * params.quantity;
    realizedPnL = netAmount - costBasis;

    user.virtualBalance += netAmount;
    user.totalInvested = Math.max(0, user.totalInvested - costBasis);
    await user.save();

    if (holding.quantity === params.quantity) {
      portfolio.holdings.splice(idx, 1);
    } else {
      const remaining = holding.quantity - params.quantity;
      portfolio.holdings[idx] = {
        ...holding,
        quantity: remaining,
        totalInvested: holding.averageBuyPrice * remaining,
        currentPrice: finalPrice,
        currentValue: remaining * finalPrice,
        profitLoss: (finalPrice - holding.averageBuyPrice) * remaining,
        profitLossPercent: ((finalPrice - holding.averageBuyPrice) / holding.averageBuyPrice) * 100,
        lastUpdated: new Date()
      };
    }

    await this.recalcPortfolio(portfolio);

    const tx = await Transaction.create({
      userId: params.userId,
      symbol,
      companyName: quote.companyName,
      type: 'SELL',
      orderType,
      quantity: params.quantity,
      price: finalPrice,
      totalAmount,
      charges,
      netAmount,
      status: 'COMPLETED',
      balanceBefore,
      balanceAfter: user.virtualBalance,
      profitLoss: realizedPnL,
      slippageBps,
      parentOrderId: params.metadata?.parentOrderId,
      triggerType: params.metadata?.triggerType,
      strategyTag: params.metadata?.strategyTag,
      executedAt: new Date()
    });

    await this.afterTrade(params.userId, user.virtualBalance, portfolio, realizedPnL);
    return { transaction: tx, newBalance: user.virtualBalance, realizedPnL, executedPrice: finalPrice };
  }

  private async recalcPortfolio(portfolio: any) {
    portfolio.totalInvestedValue = portfolio.holdings.reduce((sum: number, h: any) => sum + Number(h.totalInvested || 0), 0);
    portfolio.totalCurrentValue = portfolio.holdings.reduce((sum: number, h: any) => sum + Number(h.currentValue || 0), 0);
    portfolio.totalProfitLoss = portfolio.totalCurrentValue - portfolio.totalInvestedValue;
    portfolio.totalProfitLossPercent = portfolio.totalInvestedValue > 0
      ? (portfolio.totalProfitLoss / portfolio.totalInvestedValue) * 100
      : 0;
    await portfolio.save();
  }

  private async afterTrade(userId: string, balance: number, portfolio: any, realizedPnL: number) {
    await PortfolioSnapshot.create({
      userId,
      totalValue: balance + Number(portfolio.totalCurrentValue || 0),
      totalInvested: Number(portfolio.totalInvestedValue || 0),
      cashBalance: balance,
      profitLoss: Number(portfolio.totalProfitLoss || 0),
      profitLossPercent: Number(portfolio.totalProfitLossPercent || 0)
    });

    await gamificationService.onTradeExecuted({ userId, realizedPnL });

    const io = getSocket();
    io?.to(`user:${userId}`).emit('portfolio_update', {
      balance,
      portfolio: portfolio.holdings
    });
  }
}

export const tradeExecutionService = new TradeExecutionService();

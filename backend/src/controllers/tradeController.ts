import { Request, Response } from 'express';
import Transaction from '../models/Transaction';
import { tradeExecutionService } from '../services/modules/tradeExecutionService';

const toCsvCell = (value: unknown): string => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const buyStock = async (req: Request, res: Response): Promise<void> => {
  try {
    const { symbol, quantity, orderType = 'MARKET', limitPrice } = req.body;
    const userId = String(req.user?._id || '');

    if (!symbol || !quantity || Number(quantity) < 1 || !userId) {
      res.status(400).json({ success: false, message: 'Invalid symbol or quantity' });
      return;
    }

    const result = await tradeExecutionService.executeTrade({
      userId,
      symbol: String(symbol).toUpperCase(),
      quantity: Number(quantity),
      side: 'BUY',
      orderType: orderType === 'LIMIT' ? 'LIMIT' : 'MARKET',
      executionPrice: orderType === 'LIMIT' ? Number(limitPrice) : undefined,
      metadata: { strategyTag: 'manual-trade' }
    });

    res.json({
      success: true,
      message: `Successfully bought ${quantity} shares of ${symbol}`,
      data: { transaction: result.transaction, newBalance: result.newBalance }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Trade execution failed' });
  }
};

export const sellStock = async (req: Request, res: Response): Promise<void> => {
  try {
    const { symbol, quantity, orderType = 'MARKET', limitPrice } = req.body;
    const userId = String(req.user?._id || '');
    if (!symbol || !quantity || Number(quantity) < 1 || !userId) {
      res.status(400).json({ success: false, message: 'Invalid symbol or quantity' });
      return;
    }

    const result = await tradeExecutionService.executeTrade({
      userId,
      symbol: String(symbol).toUpperCase(),
      quantity: Number(quantity),
      side: 'SELL',
      orderType: orderType === 'LIMIT' ? 'LIMIT' : 'MARKET',
      executionPrice: orderType === 'LIMIT' ? Number(limitPrice) : undefined,
      metadata: { strategyTag: 'manual-trade' }
    });

    res.json({
      success: true,
      message: `Successfully sold ${quantity} shares of ${symbol}`,
      data: { transaction: result.transaction, newBalance: result.newBalance, realizedPnL: result.realizedPnL }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Trade execution failed' });
  }
};

export const getTradeHistory = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  const type = String(req.query.type || '').trim().toUpperCase();
  const symbol = String(req.query.symbol || '').trim().toUpperCase();

  const query: Record<string, unknown> = { userId };
  if (type === 'BUY' || type === 'SELL') query.type = type;
  if (symbol) query.symbol = symbol;

  const total = await Transaction.countDocuments(query);
  const transactions = await Transaction.find(query)
    .sort({ executedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    success: true,
    data: transactions,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    }
  });
};

export const exportTradeHistoryCsv = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  const type = String(req.query.type || '').trim().toUpperCase();
  const symbol = String(req.query.symbol || '').trim().toUpperCase();

  const query: Record<string, unknown> = { userId };
  if (type === 'BUY' || type === 'SELL') query.type = type;
  if (symbol) query.symbol = symbol;

  const rows = await Transaction.find(query).sort({ executedAt: -1 }).limit(5000);

  const header = ['Executed At', 'Type', 'Symbol', 'Company', 'Quantity', 'Price', 'Total Amount', 'Charges', 'Net Amount', 'Status', 'Slippage Bps', 'Trigger Type'];
  const body = rows.map((t) => [
    new Date(t.executedAt).toISOString(),
    t.type,
    t.symbol,
    t.companyName,
    t.quantity,
    t.price,
    t.totalAmount,
    t.charges,
    t.netAmount,
    t.status,
    t.slippageBps || 0,
    t.triggerType || ''
  ].map(toCsvCell).join(','));

  const csv = [header.join(','), ...body].join('\n');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="trade-history-${stamp}.csv"`);
  res.status(200).send(csv);
};

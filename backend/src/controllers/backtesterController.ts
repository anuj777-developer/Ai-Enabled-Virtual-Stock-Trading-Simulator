import { Request, Response } from 'express';
import { backtesterService } from '../services/modules/backtesterService';

export const runBacktest = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await backtesterService.runStrategy({
      symbol: String(req.body.symbol || '').toUpperCase(),
      period: req.body.period,
      initialCapital: Number(req.body.initialCapital || 1000000),
      shortWindow: Number(req.body.shortWindow || 10),
      longWindow: Number(req.body.longWindow || 30),
      stopLossPercent: Number(req.body.stopLossPercent || 0),
      takeProfitPercent: Number(req.body.takeProfitPercent || 0)
    });

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || 'Backtest failed' });
  }
};

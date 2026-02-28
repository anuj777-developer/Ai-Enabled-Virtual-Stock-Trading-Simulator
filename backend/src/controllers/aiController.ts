import { Request, Response } from 'express';
import { aiFeaturesService } from '../services/modules/aiFeaturesService';

export const getPricePrediction = async (req: Request, res: Response): Promise<void> => {
  const symbol = String(req.params.symbol || '').toUpperCase();
  const data = await aiFeaturesService.getPricePrediction(symbol);
  res.json({ success: true, data });
};

export const getTradeRiskAnalysis = async (req: Request, res: Response): Promise<void> => {
  const symbol = String(req.body.symbol || '').toUpperCase();
  const quantity = Number(req.body.quantity || 1);
  const side = req.body.side === 'SELL' ? 'SELL' : 'BUY';
  const data = await aiFeaturesService.getTradeRiskAnalysis(symbol, quantity, side);
  res.json({ success: true, data });
};

export const getDiversificationSuggestions = async (req: Request, res: Response): Promise<void> => {
  const userId = String(req.user?._id || '');
  const data = await aiFeaturesService.getDiversificationSuggestions(userId);
  res.json({ success: true, data });
};

export const getDailySummary = async (_req: Request, res: Response): Promise<void> => {
  const data = await aiFeaturesService.getDailyMarketSummary();
  res.json({ success: true, data });
};

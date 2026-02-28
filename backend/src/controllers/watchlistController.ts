import { Request, Response } from 'express';
import Watchlist from '../models/Watchlist';
import { stockService } from '../services/stockService';
import { getSocket } from '../services/socketService';

export const getWatchlist = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  let watchlist = await Watchlist.findOne({ userId });
  if (!watchlist) watchlist = await Watchlist.create({ userId, stocks: [] });

  const quotes = await stockService.getMultipleQuotes(watchlist.stocks.map((s) => s.symbol));
  const quoteMap = new Map(quotes.map((q) => [q.symbol, q]));

  res.json({
    success: true,
    data: watchlist.stocks.map((s) => {
      const item = typeof (s as any).toObject === 'function' ? (s as any).toObject() : s;
      return { ...item, quote: quoteMap.get(item.symbol) || null };
    })
  });
};

export const addToWatchlist = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  const { symbol } = req.body;
  if (!symbol) {
    res.status(400).json({ success: false, message: 'Symbol is required' });
    return;
  }

  const quote = await stockService.getQuote(symbol);
  let watchlist = await Watchlist.findOne({ userId });
  if (!watchlist) watchlist = await Watchlist.create({ userId, stocks: [] });

  const exists = watchlist.stocks.some((s) => s.symbol === symbol.toUpperCase());
  if (exists) {
    res.status(400).json({ success: false, message: 'Stock already in watchlist' });
    return;
  }

  watchlist.stocks.push({
    symbol: symbol.toUpperCase(),
    companyName: quote.companyName,
    exchange: quote.exchange,
    sector: quote.sector,
    addedAt: new Date()
  });

  await watchlist.save();
  res.json({ success: true, message: 'Stock added to watchlist', data: watchlist });
};

export const updateWatchlistAlert = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  const symbol = String(req.params.symbol || '').toUpperCase();
  const { alertPrice, notes } = req.body as { alertPrice?: number | null; notes?: string };

  const watchlist = await Watchlist.findOne({ userId });
  if (!watchlist) {
    res.status(404).json({ success: false, message: 'Watchlist not found' });
    return;
  }

  const idx = watchlist.stocks.findIndex((s) => s.symbol === symbol);
  if (idx === -1) {
    res.status(404).json({ success: false, message: 'Stock not found in watchlist' });
    return;
  }

  if (alertPrice !== undefined && alertPrice !== null) {
    if (Number(alertPrice) <= 0) {
      res.status(400).json({ success: false, message: 'Alert price must be greater than 0' });
      return;
    }
    const nextAlertPrice = Number(alertPrice);
    watchlist.stocks[idx].alertPrice = nextAlertPrice;

    // Set baseline state immediately so first crossing after save is not missed.
    const latestQuote = await stockService.getQuote(symbol);
    const currentState: 'ABOVE' | 'BELOW' = latestQuote.price >= nextAlertPrice ? 'ABOVE' : 'BELOW';
    watchlist.stocks[idx].lastAlertState = currentState;
    watchlist.stocks[idx].lastAlertTriggeredAt = undefined;
    watchlist.stocks[idx].lastAlertTriggeredPrice = undefined;

    // If threshold is already breached at save time, notify immediately once.
    if (currentState === 'ABOVE') {
      watchlist.stocks[idx].lastAlertTriggeredAt = new Date();
      watchlist.stocks[idx].lastAlertTriggeredPrice = latestQuote.price;
      const io = getSocket();
      io?.to(`user:${String(userId)}`).emit('watchlist_alert_triggered', {
        symbol,
        companyName: watchlist.stocks[idx].companyName,
        currentPrice: latestQuote.price,
        alertPrice: nextAlertPrice,
        direction: 'UP',
        triggeredAt: watchlist.stocks[idx].lastAlertTriggeredAt
      });
    }
  }

  if (alertPrice === null) {
    watchlist.stocks[idx].alertPrice = undefined;
    watchlist.stocks[idx].lastAlertState = undefined;
    watchlist.stocks[idx].lastAlertTriggeredAt = undefined;
    watchlist.stocks[idx].lastAlertTriggeredPrice = undefined;
  }
  if (notes !== undefined) watchlist.stocks[idx].notes = notes;

  await watchlist.save();
  res.json({ success: true, message: 'Watchlist alert updated', data: watchlist.stocks[idx] });
};

export const removeFromWatchlist = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?._id;
  const symbol = req.params.symbol?.toUpperCase();

  const watchlist = await Watchlist.findOne({ userId });
  if (!watchlist) {
    res.status(404).json({ success: false, message: 'Watchlist not found' });
    return;
  }

  watchlist.stocks = watchlist.stocks.filter((s) => s.symbol !== symbol) as any;
  await watchlist.save();

  res.json({ success: true, message: 'Removed from watchlist', data: watchlist });
};

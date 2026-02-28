import { Request, Response } from 'express';
import { POPULAR_INDIAN_STOCKS, stockService } from '../services/stockService';
import { StockQuote } from '../services/stockService';

const fallbackQuotes = (symbols: string[]): StockQuote[] => {
  const now = Date.now();
  return symbols.map((symbol, i) => {
    const base = 500 + i * 120;
    const swing = (((now / 1000 + i * 13) % 17) - 8) / 10;
    const price = Number((base + swing).toFixed(2));
    const change = Number((swing / 5).toFixed(2));
    const changePercent = Number(((change / Math.max(1, price - change)) * 100).toFixed(2));
    const meta = POPULAR_INDIAN_STOCKS.find((s) => s.symbol === symbol);

    return {
      symbol,
      companyName: meta?.name || symbol,
      price,
      change,
      changePercent,
      volume: 1000000 + i * 45000,
      marketCap: 100000000000 + i * 30000000000,
      high52Week: Number((price * 1.24).toFixed(2)),
      low52Week: Number((price * 0.74).toFixed(2)),
      dayHigh: Number((price * 1.01).toFixed(2)),
      dayLow: Number((price * 0.99).toFixed(2)),
      openPrice: Number((price * 0.995).toFixed(2)),
      previousClose: Number((price - change).toFixed(2)),
      pe: 18 + i,
      eps: 12 + i * 0.6,
      dividendYield: 0.01,
      avgVolume: 900000 + i * 40000,
      exchange: 'NSE',
      currency: 'INR',
      sector: 'Diversified',
      industry: 'Listed Equity',
      logoUrl: ''
    };
  });
};

export const getQuote = async (req: Request, res: Response): Promise<void> => {
  const quote = await stockService.getQuote(req.params.symbol);
  res.json({ success: true, data: quote });
};

export const setManualPrice = async (req: Request, res: Response): Promise<void> => {
  const symbol = String(req.body.symbol || '').trim().toUpperCase();
  const price = Number(req.body.price);
  const ttlSeconds = Number(req.body.ttlSeconds || 3600);

  await stockService.setManualPrice(symbol, price, ttlSeconds);
  const quote = await stockService.getQuote(symbol);
  res.json({ success: true, message: 'Stock value updated', data: quote });
};

export const clearManualPrice = async (req: Request, res: Response): Promise<void> => {
  const symbol = String(req.params.symbol || '').trim().toUpperCase();
  await stockService.clearManualPrice(symbol);
  const quote = await stockService.getQuote(symbol);
  res.json({ success: true, message: 'Manual stock value removed', data: quote });
};

export const getHistorical = async (req: Request, res: Response): Promise<void> => {
  const period = (req.query.period as any) || '1mo';
  const data = await stockService.getHistoricalData(req.params.symbol, period);
  res.json({ success: true, data });
};

export const searchStocks = async (req: Request, res: Response): Promise<void> => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    res.json({ success: true, data: [] });
    return;
  }
  const data = await stockService.searchStocks(q);
  res.json({ success: true, data });
};

export const getMarketOverview = async (_req: Request, res: Response): Promise<void> => {
  let data = await stockService.getMarketOverview();
  if (!data.length) {
    data = fallbackQuotes(['^NSEI', '^BSESN', '^NSEBANK']);
  }
  res.json({ success: true, data });
};

export const getTopGainers = async (_req: Request, res: Response): Promise<void> => {
  const symbols = POPULAR_INDIAN_STOCKS.map((s) => s.symbol).slice(0, 12);
  let quotes = await stockService.getMultipleQuotes(symbols);
  if (!quotes.length) {
    quotes = fallbackQuotes(symbols);
  }
  const gainers = quotes.sort((a, b) => b.changePercent - a.changePercent).slice(0, 8);
  res.json({ success: true, data: gainers });
};

export const getPopular = async (_req: Request, res: Response): Promise<void> => {
  const symbols = POPULAR_INDIAN_STOCKS.map((s) => s.symbol);
  let data = await stockService.getMultipleQuotes(symbols);
  if (!data.length) {
    data = fallbackQuotes(symbols);
  }
  res.json({ success: true, data });
};

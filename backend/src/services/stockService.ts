import { cacheService } from './cacheService';

export interface StockQuote {
  symbol: string;
  companyName: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  high52Week: number;
  low52Week: number;
  dayHigh: number;
  dayLow: number;
  openPrice: number;
  previousClose: number;
  pe: number;
  eps: number;
  dividendYield: number;
  avgVolume: number;
  exchange: string;
  currency: string;
  sector: string;
  industry: string;
  logoUrl: string;
}

export interface HistoricalData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export const POPULAR_INDIAN_STOCKS = [
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank' },
  { symbol: 'INFY.NS', name: 'Infosys' },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank' },
  { symbol: 'SBIN.NS', name: 'State Bank of India' },
  { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel' },
  { symbol: 'ITC.NS', name: 'ITC Limited' }
];

class StockService {
  private yahooModule: any | null = null;
  private readonly manualQuotePrefix = 'manual_quote:';

  private async getYahooFinance(): Promise<any> {
    if (this.yahooModule) return this.yahooModule;
    try {
      const mod: any = await import('yahoo-finance2');
      this.yahooModule = mod.default || mod;
      return this.yahooModule;
    } catch {
      this.yahooModule = null;
      return null;
    }
  }

  private getFallbackQuote(symbol: string): StockQuote {
    const meta = POPULAR_INDIAN_STOCKS.find((s) => s.symbol === symbol);
    const idx = Math.max(0, POPULAR_INDIAN_STOCKS.findIndex((s) => s.symbol === symbol));
    const base = 800 + idx * 140;
    const delta = (((Date.now() / 1000 + idx * 7) % 21) - 10) / 10;
    const price = Number((base + delta).toFixed(2));
    const previousClose = Number((price - delta / 2).toFixed(2));
    const change = Number((price - previousClose).toFixed(2));
    const changePercent = Number(((change / Math.max(1, previousClose)) * 100).toFixed(2));

    return {
      symbol,
      companyName: meta?.name || symbol,
      price,
      change,
      changePercent,
      volume: 1000000 + idx * 50000,
      marketCap: 100000000000 + idx * 25000000000,
      high52Week: Number((price * 1.22).toFixed(2)),
      low52Week: Number((price * 0.74).toFixed(2)),
      dayHigh: Number((price * 1.01).toFixed(2)),
      dayLow: Number((price * 0.99).toFixed(2)),
      openPrice: Number((price * 0.995).toFixed(2)),
      previousClose,
      pe: 20 + idx,
      eps: 12 + idx * 0.5,
      dividendYield: 0.01,
      avgVolume: 900000 + idx * 45000,
      exchange: 'NSE',
      currency: 'INR',
      sector: 'Diversified',
      industry: 'Listed Equity',
      logoUrl: ''
    };
  }

  private getFallbackHistorical(symbol: string, period: '1d'|'5d'|'1mo'|'3mo'|'6mo'|'1y'|'2y'|'5y'): HistoricalData[] {
    const pointsByPeriod: Record<typeof period, number> = {
      '1d': 78,
      '5d': 40,
      '1mo': 30,
      '3mo': 65,
      '6mo': 130,
      '1y': 52,
      '2y': 104,
      '5y': 60
    };
    const intervalMsByPeriod: Record<typeof period, number> = {
      '1d': 5 * 60 * 1000,
      '5d': 60 * 60 * 1000,
      '1mo': 24 * 60 * 60 * 1000,
      '3mo': 24 * 60 * 60 * 1000,
      '6mo': 24 * 60 * 60 * 1000,
      '1y': 7 * 24 * 60 * 60 * 1000,
      '2y': 7 * 24 * 60 * 60 * 1000,
      '5y': 30 * 24 * 60 * 60 * 1000
    };
    const points = pointsByPeriod[period];
    const intervalMs = intervalMsByPeriod[period];
    const seed = this.getFallbackQuote(symbol).price;
    const out: HistoricalData[] = [];

    for (let i = points - 1; i >= 0; i -= 1) {
      const t = Date.now() - i * intervalMs;
      const wave = Math.sin((i / Math.max(1, points)) * Math.PI * 6) * (seed * 0.012);
      const trend = ((points - i) / points) * (seed * 0.004);
      const noise = (((i * 19) % 17) - 8) * (seed * 0.0007);
      const close = Number((seed + wave + trend + noise).toFixed(2));
      const open = Number((close + Math.sin(i) * (seed * 0.0015)).toFixed(2));
      const high = Number((Math.max(open, close) + seed * 0.0018).toFixed(2));
      const low = Number((Math.min(open, close) - seed * 0.0018).toFixed(2));
      out.push({
        date: new Date(t).toISOString(),
        open,
        high,
        low,
        close,
        volume: 900000 + Math.floor((Math.abs(wave + noise) + 1) * 100000)
      });
    }

    return out;
  }

  private applyManualPrice(quote: StockQuote, symbol: string, manualPrice: number): StockQuote {
    const previousClose = quote.previousClose > 0 ? quote.previousClose : manualPrice;
    const change = Number((manualPrice - previousClose).toFixed(2));
    const changePercent = Number(((change / Math.max(1, previousClose)) * 100).toFixed(2));
    const dayHighBase = quote.dayHigh > 0 ? quote.dayHigh : manualPrice;
    const dayLowBase = quote.dayLow > 0 ? quote.dayLow : manualPrice;

    return {
      ...quote,
      symbol,
      price: manualPrice,
      change,
      changePercent,
      dayHigh: Number(Math.max(dayHighBase, manualPrice).toFixed(2)),
      dayLow: Number(Math.min(dayLowBase, manualPrice).toFixed(2))
    };
  }

  private async getManualPrice(symbol: string): Promise<number | null> {
    const raw = await cacheService.get(`${this.manualQuotePrefix}${symbol}`);
    if (!raw) return null;

    try {
      const parsed = JSON.parse(raw) as { price?: number };
      const price = Number(parsed.price);
      return Number.isFinite(price) && price > 0 ? price : null;
    } catch {
      return null;
    }
  }

  async getQuote(symbol: string): Promise<StockQuote> {
    const manualPrice = await this.getManualPrice(symbol);
    const yahooFinance = await this.getYahooFinance();
    const cacheKey = `quote:${symbol}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      const quote = JSON.parse(cached) as StockQuote;
      return manualPrice !== null ? this.applyManualPrice(quote, symbol, manualPrice) : quote;
    }

    if (!yahooFinance || typeof yahooFinance.quote !== 'function') {
      const fallback = this.getFallbackQuote(symbol);
      const manualQuote = manualPrice !== null ? this.applyManualPrice(fallback, symbol, manualPrice) : fallback;
      await cacheService.set(cacheKey, JSON.stringify(manualQuote), 15);
      return manualQuote;
    }

    let stockQuote: StockQuote;
    try {
      const quote: any = await yahooFinance.quote(symbol as any);
      stockQuote = {
        symbol: quote.symbol,
        companyName: quote.longName || quote.shortName || symbol,
        price: quote.regularMarketPrice || 0,
        change: quote.regularMarketChange || 0,
        changePercent: quote.regularMarketChangePercent || 0,
        volume: quote.regularMarketVolume || 0,
        marketCap: quote.marketCap || 0,
        high52Week: quote.fiftyTwoWeekHigh || 0,
        low52Week: quote.fiftyTwoWeekLow || 0,
        dayHigh: quote.regularMarketDayHigh || 0,
        dayLow: quote.regularMarketDayLow || 0,
        openPrice: quote.regularMarketOpen || 0,
        previousClose: quote.regularMarketPreviousClose || 0,
        pe: quote.trailingPE || 0,
        eps: quote.epsTrailingTwelveMonths || 0,
        dividendYield: quote.dividendYield || 0,
        avgVolume: quote.averageDailyVolume3Month || 0,
        exchange: quote.fullExchangeName || quote.exchange || 'NSE',
        currency: quote.currency || 'INR',
        sector: 'Unknown',
        industry: 'Unknown',
        logoUrl: ''
      };
    } catch {
      stockQuote = this.getFallbackQuote(symbol);
    }

    if (manualPrice !== null) {
      stockQuote = this.applyManualPrice(stockQuote, symbol, manualPrice);
    }

    await cacheService.set(cacheKey, JSON.stringify(stockQuote), 15);
    return stockQuote;
  }

  async getMultipleQuotes(symbols: string[]): Promise<StockQuote[]> {
    const results = await Promise.allSettled(symbols.map((s) => this.getQuote(s)));
    return results
      .filter((r): r is PromiseFulfilledResult<StockQuote> => r.status === 'fulfilled')
      .map((r) => r.value);
  }

  async getHistoricalData(symbol: string, period: '1d'|'5d'|'1mo'|'3mo'|'6mo'|'1y'|'2y'|'5y' = '1mo'): Promise<HistoricalData[]> {
    const yahooFinance = await this.getYahooFinance();
    const cacheKey = `historical:v2:${symbol}:${period}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) return JSON.parse(cached) as HistoricalData[];

    if (!yahooFinance || typeof yahooFinance.historical !== 'function') {
      const fallback = this.getFallbackHistorical(symbol, period);
      await cacheService.set(cacheKey, JSON.stringify(fallback), 300);
      return fallback;
    }

    let data: HistoricalData[];
    try {
      const endDate = new Date();
      const startDate = this.getStartDate(period);
      const result: any[] = await yahooFinance.historical(symbol as any, {
        period1: startDate,
        period2: endDate,
        interval: period === '1d' ? '5m' : period === '5d' ? '1h' : '1d'
      } as any);

      data = result.map((item: any) => ({
        date: item.date.toISOString(),
        open: item.open || 0,
        high: item.high || 0,
        low: item.low || 0,
        close: item.close || 0,
        volume: item.volume || 0
      })).filter((x) => Number.isFinite(x.close) && x.close > 0);
    } catch {
      data = this.getFallbackHistorical(symbol, period);
    }

    if (data.length < 2) {
      data = this.getFallbackHistorical(symbol, period);
    }

    const ttl = period === '1d' ? 60 : period === '5d' ? 300 : 3600;
    await cacheService.set(cacheKey, JSON.stringify(data), ttl);
    return data;
  }

  async searchStocks(query: string): Promise<Array<{symbol: string; name: string; exchange: string; type: string}>> {
    const yahooFinance = await this.getYahooFinance();
    const cacheKey = `search:${query}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) return JSON.parse(cached);

    let stocks: Array<{symbol: string; name: string; exchange: string; type: string}> = [];
    if (yahooFinance && typeof yahooFinance.search === 'function') {
      try {
        const results: any = await yahooFinance.search(query, { quotesCount: 10, newsCount: 0 } as any);
        stocks = (results.quotes || [])
          .filter((q: any) => q.quoteType === 'EQUITY')
          .slice(0, 8)
          .map((q: any) => ({
            symbol: q.symbol || '',
            name: q.longname || q.shortname || q.symbol || 'Unknown',
            exchange: q.exchange || 'NSE',
            type: q.quoteType || 'EQUITY'
          }));
      } catch {
        stocks = [];
      }
    }
    if (!stocks.length) {
      const q = query.toLowerCase();
      stocks = POPULAR_INDIAN_STOCKS
        .filter((s) => s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q))
        .slice(0, 8)
        .map((s) => ({ symbol: s.symbol, name: s.name, exchange: 'NSE', type: 'EQUITY' }));
    }

    await cacheService.set(cacheKey, JSON.stringify(stocks), 300);
    return stocks;
  }

  async getMarketOverview(): Promise<StockQuote[]> {
    return this.getMultipleQuotes(['^NSEI', '^BSESN', '^NSEBANK']);
  }

  async setManualPrice(symbol: string, price: number, ttlSeconds = 3600): Promise<void> {
    await cacheService.set(`${this.manualQuotePrefix}${symbol}`, JSON.stringify({ price }), ttlSeconds);
    await cacheService.del(`quote:${symbol}`);
  }

  async clearManualPrice(symbol: string): Promise<void> {
    await cacheService.del(`${this.manualQuotePrefix}${symbol}`);
    await cacheService.del(`quote:${symbol}`);
  }

  private getStartDate(period: string): Date {
    const now = new Date();
    const map: Record<string, number> = { '1d': 1, '5d': 5, '1mo': 30, '3mo': 90, '6mo': 180, '1y': 365, '2y': 730, '5y': 1825 };
    const days = map[period] || 30;
    return new Date(now.getTime() - days * 86400000);
  }
}

export const stockService = new StockService();

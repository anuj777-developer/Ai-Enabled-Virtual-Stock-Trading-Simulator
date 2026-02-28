import { stockService } from '../stockService';

type StrategyInput = {
  symbol: string;
  period?: '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y';
  initialCapital?: number;
  shortWindow?: number;
  longWindow?: number;
  stopLossPercent?: number;
  takeProfitPercent?: number;
};

const mean = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

const sma = (series: number[], idx: number, window: number): number | null => {
  if (idx < window - 1) return null;
  return mean(series.slice(idx - window + 1, idx + 1));
};

export class BacktesterService {
  async runStrategy(input: StrategyInput) {
    const symbol = input.symbol;
    const period = input.period || '1y';
    const shortWindow = Math.max(3, Number(input.shortWindow || 10));
    const longWindow = Math.max(shortWindow + 2, Number(input.longWindow || 30));
    const initialCapital = Math.max(10000, Number(input.initialCapital || 1000000));
    const stopLossPct = Math.max(0, Number(input.stopLossPercent || 0));
    const takeProfitPct = Math.max(0, Number(input.takeProfitPercent || 0));

    const hist = await stockService.getHistoricalData(symbol, period as any);
    const closes = hist.map((h) => Number(h.close || 0));

    let cash = initialCapital;
    let qty = 0;
    let entryPrice = 0;
    let wins = 0;
    let losses = 0;
    let peak = initialCapital;
    let maxDrawdown = 0;
    const equityCurve: number[] = [];

    for (let i = 0; i < closes.length; i += 1) {
      const price = closes[i];
      if (!price || price <= 0) continue;

      const shortSma = sma(closes, i, shortWindow);
      const longSma = sma(closes, i, longWindow);
      const prevShort = sma(closes, i - 1, shortWindow);
      const prevLong = sma(closes, i - 1, longWindow);

      const crossUp = shortSma !== null && longSma !== null && prevShort !== null && prevLong !== null && prevShort <= prevLong && shortSma > longSma;
      const crossDown = shortSma !== null && longSma !== null && prevShort !== null && prevLong !== null && prevShort >= prevLong && shortSma < longSma;

      if (qty === 0 && crossUp) {
        qty = Math.floor(cash / price);
        if (qty > 0) {
          cash -= qty * price;
          entryPrice = price;
        }
      }

      if (qty > 0) {
        const pnlPct = ((price - entryPrice) / entryPrice) * 100;
        const hitStop = stopLossPct > 0 && pnlPct <= -stopLossPct;
        const hitTake = takeProfitPct > 0 && pnlPct >= takeProfitPct;

        if (crossDown || hitStop || hitTake) {
          cash += qty * price;
          if (price >= entryPrice) wins += 1;
          else losses += 1;
          qty = 0;
          entryPrice = 0;
        }
      }

      const equity = cash + qty * price;
      peak = Math.max(peak, equity);
      const dd = peak > 0 ? (equity - peak) / peak : 0;
      maxDrawdown = Math.min(maxDrawdown, dd);
      equityCurve.push(equity);
    }

    const finalValue = equityCurve[equityCurve.length - 1] || initialCapital;
    const years = Math.max(0.25, closes.length / 252);
    const cagr = Math.pow(finalValue / initialCapital, 1 / years) - 1;
    const totalTrades = wins + losses;
    const winRate = totalTrades > 0 ? wins / totalTrades : 0;

    return {
      symbol,
      period,
      params: { shortWindow, longWindow, stopLossPct, takeProfitPct, initialCapital },
      metrics: {
        finalValue: Number(finalValue.toFixed(2)),
        cagrPercent: Number((cagr * 100).toFixed(3)),
        winRatePercent: Number((winRate * 100).toFixed(3)),
        maxDrawdownPercent: Number((maxDrawdown * 100).toFixed(3)),
        totalTrades
      },
      equityCurve: equityCurve.map((v, i) => ({ i, value: Number(v.toFixed(2)) }))
    };
  }
}

export const backtesterService = new BacktesterService();

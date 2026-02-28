export type Candle = { date: string; open: number; high: number; low: number; close: number; volume: number };

type IndicatorPoint = { date: string; value: number };

const mean = (values: number[]): number => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

const stdDev = (values: number[]): number => {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = mean(values.map((v) => (v - m) ** 2));
  return Math.sqrt(variance);
};

const emaSeries = (values: number[], period: number): number[] => {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out: number[] = [];
  let ema = values[0];
  for (let i = 0; i < values.length; i += 1) {
    ema = i === 0 ? values[i] : values[i] * k + ema * (1 - k);
    out.push(ema);
  }
  return out;
};

const smaSeries = (values: number[], period: number): Array<number | null> => {
  const out: Array<number | null> = [];
  for (let i = 0; i < values.length; i += 1) {
    if (i < period - 1) {
      out.push(null);
      continue;
    }
    out.push(mean(values.slice(i - period + 1, i + 1)));
  }
  return out;
};

export class IndicatorService {
  computeRSI(candles: Candle[], period = 14): IndicatorPoint[] {
    const closes = candles.map((c) => c.close);
    if (closes.length < period + 1) return [];

    let gains = 0;
    let losses = 0;
    for (let i = 1; i <= period; i += 1) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) gains += diff;
      else losses += Math.abs(diff);
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;
    const out: IndicatorPoint[] = [];

    for (let i = period + 1; i < closes.length; i += 1) {
      const diff = closes[i] - closes[i - 1];
      const gain = Math.max(diff, 0);
      const loss = Math.max(-diff, 0);

      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;

      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      const rsi = 100 - (100 / (1 + rs));
      out.push({ date: candles[i].date, value: Number(rsi.toFixed(4)) });
    }

    return out;
  }

  computeMACD(candles: Candle[]): Array<{ date: string; macd: number; signal: number; histogram: number }> {
    const closes = candles.map((c) => c.close);
    if (closes.length < 35) return [];
    const ema12 = emaSeries(closes, 12);
    const ema26 = emaSeries(closes, 26);
    const macdRaw = closes.map((_, i) => ema12[i] - ema26[i]);
    const signal = emaSeries(macdRaw, 9);

    return candles.map((c, i) => ({
      date: c.date,
      macd: Number(macdRaw[i].toFixed(5)),
      signal: Number(signal[i].toFixed(5)),
      histogram: Number((macdRaw[i] - signal[i]).toFixed(5))
    }));
  }

  computeBollingerBands(candles: Candle[], period = 20, multiplier = 2): Array<{ date: string; middle: number; upper: number; lower: number }> {
    const closes = candles.map((c) => c.close);
    const out: Array<{ date: string; middle: number; upper: number; lower: number }> = [];

    for (let i = 0; i < closes.length; i += 1) {
      if (i < period - 1) continue;
      const slice = closes.slice(i - period + 1, i + 1);
      const m = mean(slice);
      const sd = stdDev(slice);
      out.push({
        date: candles[i].date,
        middle: Number(m.toFixed(4)),
        upper: Number((m + multiplier * sd).toFixed(4)),
        lower: Number((m - multiplier * sd).toFixed(4))
      });
    }

    return out;
  }

  computeEMA(candles: Candle[], period = 20): IndicatorPoint[] {
    const closes = candles.map((c) => c.close);
    return emaSeries(closes, period).map((value, i) => ({ date: candles[i].date, value: Number(value.toFixed(4)) }));
  }

  computeSMA(candles: Candle[], period = 20): IndicatorPoint[] {
    const closes = candles.map((c) => c.close);
    return smaSeries(closes, period)
      .map((value, i) => (value === null ? null : { date: candles[i].date, value: Number(value.toFixed(4)) }))
      .filter((x): x is IndicatorPoint => x !== null);
  }

  computeVWAP(candles: Candle[]): IndicatorPoint[] {
    let cumulativePV = 0;
    let cumulativeVol = 0;

    return candles.map((c) => {
      const typicalPrice = (c.high + c.low + c.close) / 3;
      cumulativePV += typicalPrice * c.volume;
      cumulativeVol += c.volume;
      const vwap = cumulativeVol > 0 ? cumulativePV / cumulativeVol : c.close;
      return { date: c.date, value: Number(vwap.toFixed(4)) };
    });
  }
}

export const indicatorService = new IndicatorService();

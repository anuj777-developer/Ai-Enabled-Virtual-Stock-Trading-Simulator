import { Request, Response } from 'express';
import { stockService } from '../services/stockService';
import { indicatorService } from '../services/modules/indicatorService';

export const getIndicators = async (req: Request, res: Response): Promise<void> => {
  const symbol = String(req.params.symbol || '').toUpperCase();
  const period = String(req.query.period || '3mo') as '1d' | '5d' | '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y';

  const candles = await stockService.getHistoricalData(symbol, period);
  const rsi = indicatorService.computeRSI(candles as any, Number(req.query.rsiPeriod || 14));
  const macd = indicatorService.computeMACD(candles as any);
  const bands = indicatorService.computeBollingerBands(candles as any, Number(req.query.bbPeriod || 20), Number(req.query.bbStd || 2));
  const ema = indicatorService.computeEMA(candles as any, Number(req.query.emaPeriod || 20));
  const sma = indicatorService.computeSMA(candles as any, Number(req.query.smaPeriod || 20));
  const vwap = indicatorService.computeVWAP(candles as any);

  res.json({
    success: true,
    data: {
      symbol,
      period,
      latest: {
        rsi: rsi[rsi.length - 1]?.value ?? null,
        macd: macd[macd.length - 1] ?? null,
        bollinger: bands[bands.length - 1] ?? null,
        ema: ema[ema.length - 1]?.value ?? null,
        sma: sma[sma.length - 1]?.value ?? null,
        vwap: vwap[vwap.length - 1]?.value ?? null
      },
      series: {
        rsi,
        macd,
        bollingerBands: bands,
        ema,
        sma,
        vwap
      }
    }
  });
};

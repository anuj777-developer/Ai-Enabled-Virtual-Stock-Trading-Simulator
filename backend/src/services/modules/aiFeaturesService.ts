import { indicatorService } from './indicatorService';
import { stockService } from '../stockService';
import Portfolio from '../../models/Portfolio';

export class AiFeaturesService {
  async getPricePrediction(symbol: string) {
    const hist = await stockService.getHistoricalData(symbol, '3mo');
    const closes = hist.map((h) => Number(h.close || 0)).filter((x) => x > 0);
    const momentum = closes.length > 2 ? (closes[closes.length - 1] - closes[closes.length - 6]) / closes[closes.length - 6] : 0;

    const rsi = indicatorService.computeRSI(hist as any, 14);
    const macd = indicatorService.computeMACD(hist as any);

    const latestRsi = rsi[rsi.length - 1]?.value ?? 50;
    const latestMacd = macd[macd.length - 1];
    const score =
      (momentum * 120) +
      ((latestRsi - 50) * 0.6) +
      ((latestMacd?.histogram || 0) * 25);

    const upProbability = Math.max(0.05, Math.min(0.95, 0.5 + score / 100));
    const downProbability = 1 - upProbability;
    const confidence = Math.abs(upProbability - 0.5) * 2;

    return {
      symbol,
      direction: upProbability >= 0.5 ? 'UP' : 'DOWN',
      probabilityUp: Number((upProbability * 100).toFixed(2)),
      probabilityDown: Number((downProbability * 100).toFixed(2)),
      confidenceScore: Number((confidence * 100).toFixed(2)),
      model: 'Momentum+Indicators-v1'
    };
  }

  async getTradeRiskAnalysis(symbol: string, quantity: number, side: 'BUY' | 'SELL') {
    const [quote, hist] = await Promise.all([
      stockService.getQuote(symbol),
      stockService.getHistoricalData(symbol, '1mo')
    ]);

    const closes = hist.map((h) => Number(h.close || 0)).filter((v) => v > 0);
    const returns = closes.slice(1).map((v, i) => (v - closes[i]) / closes[i]);
    const volatility = returns.length > 1
      ? Math.sqrt(returns.reduce((acc, x) => acc + x * x, 0) / returns.length) * Math.sqrt(252)
      : 0.2;

    const positionValue = quote.price * Math.max(1, quantity);
    const var95 = positionValue * volatility * 1.65 / Math.sqrt(252);

    const riskScore = Math.max(1, Math.min(100, volatility * 220 + (positionValue / 1000000) * 18));
    const riskBand = riskScore < 35 ? 'LOW' : riskScore < 65 ? 'MEDIUM' : 'HIGH';

    return {
      symbol,
      side,
      quantity,
      estimatedVolatilityAnnualized: Number((volatility * 100).toFixed(3)),
      valueAtRisk95: Number(var95.toFixed(2)),
      riskScore: Number(riskScore.toFixed(2)),
      riskBand,
      recommendation: riskBand === 'HIGH'
        ? 'Reduce size or place stop-loss to control downside.'
        : 'Risk profile is acceptable for simulated execution.'
    };
  }

  async getDiversificationSuggestions(userId: string) {
    const portfolio = await Portfolio.findOne({ userId });
    if (!portfolio || portfolio.holdings.length === 0) {
      return {
        concentration: [],
        suggestions: ['Start with diversified exposure across Banking, IT, FMCG, and Index ETFs.']
      };
    }

    const total = portfolio.holdings.reduce((sum, h) => sum + Number(h.currentValue || 0), 0);
    const concentration = portfolio.holdings
      .map((h) => ({
        symbol: h.symbol,
        weight: total > 0 ? Number((((h.currentValue || 0) / total) * 100).toFixed(2)) : 0,
        sector: h.sector || 'Unknown'
      }))
      .sort((a, b) => b.weight - a.weight);

    const top = concentration[0];
    const suggestions: string[] = [];
    if (top && top.weight > 35) {
      suggestions.push(`Reduce concentration in ${top.symbol} (${top.weight}%) below 30%.`);
    }

    const sectors = new Set(concentration.map((c) => c.sector));
    if (sectors.size < 4) {
      suggestions.push('Increase sector diversification. Target at least 4 sectors.');
    }

    suggestions.push('Maintain 10-20% cash for volatility and opportunistic entries.');

    return { concentration, suggestions };
  }

  async getDailyMarketSummary() {
    const [overview, gainers] = await Promise.all([
      stockService.getMarketOverview(),
      stockService.getMultipleQuotes(['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS'])
    ]);

    const sentimentScore = overview.reduce((acc, x) => acc + Number(x.changePercent || 0), 0) / Math.max(1, overview.length);

    return {
      generatedAt: new Date().toISOString(),
      sentiment: sentimentScore >= 0 ? 'Risk-on' : 'Risk-off',
      summary: `NSE basket is ${sentimentScore >= 0 ? 'trending positive' : 'trending cautious'} with avg move ${sentimentScore.toFixed(2)}%.`,
      highlights: gainers
        .sort((a, b) => Number(b.changePercent || 0) - Number(a.changePercent || 0))
        .slice(0, 3)
        .map((g) => `${g.symbol}: ${(g.changePercent || 0).toFixed(2)}%`)
    };
  }
}

export const aiFeaturesService = new AiFeaturesService();

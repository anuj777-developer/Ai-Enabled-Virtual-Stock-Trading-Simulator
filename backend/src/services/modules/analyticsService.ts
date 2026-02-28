import Portfolio from '../../models/Portfolio';
import PortfolioSnapshot from '../../models/PortfolioSnapshot';
import { stockService } from '../stockService';

const mean = (values: number[]): number => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
const stdDev = (values: number[]): number => {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(mean(values.map((v) => (v - m) ** 2)));
};

const returnsFromSeries = (values: number[]): number[] => {
  const out: number[] = [];
  for (let i = 1; i < values.length; i += 1) {
    const prev = values[i - 1];
    if (prev <= 0) continue;
    out.push((values[i] - prev) / prev);
  }
  return out;
};

export class AnalyticsService {
  async getPortfolioAnalytics(userId: string) {
    const [portfolio, snapshots, niftyHist] = await Promise.all([
      Portfolio.findOne({ userId }),
      PortfolioSnapshot.find({ userId }).sort({ snapshotDate: 1 }).limit(365),
      stockService.getHistoricalData('^NSEI', '1y')
    ]);

    const values = snapshots.map((s) => Number(s.totalValue || 0)).filter((v) => Number.isFinite(v) && v > 0);
    const portfolioReturns = returnsFromSeries(values);
    const niftyReturns = returnsFromSeries(niftyHist.map((x) => Number(x.close || 0)).filter((v) => v > 0));

    const volatility = stdDev(portfolioReturns) * Math.sqrt(252);
    const avgReturn = mean(portfolioReturns) * 252;
    const riskFree = 0.06;
    const sharpe = volatility > 0 ? (avgReturn - riskFree) / volatility : 0;

    const downside = portfolioReturns.filter((x) => x < 0);
    const downsideVol = stdDev(downside) * Math.sqrt(252);
    const sortino = downsideVol > 0 ? (avgReturn - riskFree) / downsideVol : 0;

    const alignedLen = Math.min(portfolioReturns.length, niftyReturns.length);
    const pr = portfolioReturns.slice(-alignedLen);
    const nr = niftyReturns.slice(-alignedLen);
    const meanPr = mean(pr);
    const meanNr = mean(nr);
    const covariance = alignedLen > 1
      ? pr.reduce((acc, x, i) => acc + (x - meanPr) * (nr[i] - meanNr), 0) / (alignedLen - 1)
      : 0;
    const marketVar = alignedLen > 1
      ? nr.reduce((acc, x) => acc + (x - meanNr) ** 2, 0) / (alignedLen - 1)
      : 0;
    const beta = marketVar > 0 ? covariance / marketVar : 0;

    let peak = values[0] || 0;
    let maxDrawdown = 0;
    const drawdowns = values.map((v, i) => {
      peak = Math.max(peak, v);
      const dd = peak > 0 ? (v - peak) / peak : 0;
      maxDrawdown = Math.min(maxDrawdown, dd);
      return { index: i, value: Number((dd * 100).toFixed(3)) };
    });

    const holdings = portfolio?.holdings || [];
    const totalCurrent = holdings.reduce((sum, h) => sum + Number(h.currentValue || 0), 0);
    const riskHeatmap = holdings.map((h) => {
      const weight = totalCurrent > 0 ? Number(h.currentValue || 0) / totalCurrent : 0;
      const pnlPct = Number(h.profitLossPercent || 0);
      const riskScore = Math.max(0, Math.min(100, Math.abs(pnlPct) * 1.6 + weight * 100 * 0.6));
      return {
        symbol: h.symbol,
        weight: Number((weight * 100).toFixed(2)),
        volatilityBand: pnlPct >= 0 ? 'MEDIUM' : 'HIGH',
        riskScore: Number(riskScore.toFixed(2))
      };
    });

    const latestValue = values[values.length - 1] || 0;
    const monteCarlo = this.runMonteCarlo(latestValue, mean(portfolioReturns), stdDev(portfolioReturns));

    return {
      sharpeRatio: Number(sharpe.toFixed(4)),
      sortinoRatio: Number(sortino.toFixed(4)),
      betaVsNifty: Number(beta.toFixed(4)),
      volatilityAnnualized: Number((volatility * 100).toFixed(4)),
      drawdown: {
        maxDrawdownPercent: Number((maxDrawdown * 100).toFixed(4)),
        series: drawdowns
      },
      riskHeatmap,
      monteCarlo,
      sampleSize: portfolioReturns.length
    };
  }

  private runMonteCarlo(startValue: number, drift: number, vol: number) {
    const paths = 200;
    const horizonDays = 60;
    const dt = 1 / 252;
    const outcomes: number[] = [];

    for (let i = 0; i < paths; i += 1) {
      let value = startValue || 1;
      for (let d = 0; d < horizonDays; d += 1) {
        const shock = (Math.random() * 2 - 1) * vol * Math.sqrt(dt);
        value *= Math.max(0.25, 1 + drift * dt + shock);
      }
      outcomes.push(value);
    }

    outcomes.sort((a, b) => a - b);
    const p = (x: number) => outcomes[Math.floor((outcomes.length - 1) * x)] || 0;

    return {
      horizonDays,
      expected: Number(mean(outcomes).toFixed(2)),
      p10: Number(p(0.1).toFixed(2)),
      p50: Number(p(0.5).toFixed(2)),
      p90: Number(p(0.9).toFixed(2))
    };
  }
}

export const analyticsService = new AnalyticsService();

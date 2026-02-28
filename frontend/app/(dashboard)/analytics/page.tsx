'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/api/analytics/portfolio').then((res) => setData(res.data.data)).catch(() => undefined);
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Portfolio Analytics</h1>
        <p className="text-sm text-text-secondary mt-1">Sharpe, Sortino, Beta, volatility, drawdown, risk heatmap, Monte Carlo.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="card p-4"><p className="text-xs text-text-muted">Sharpe Ratio</p><p className="mono text-lg">{data?.sharpeRatio ?? '-'}</p></div>
        <div className="card p-4"><p className="text-xs text-text-muted">Sortino Ratio</p><p className="mono text-lg">{data?.sortinoRatio ?? '-'}</p></div>
        <div className="card p-4"><p className="text-xs text-text-muted">Beta vs NIFTY</p><p className="mono text-lg">{data?.betaVsNifty ?? '-'}</p></div>
        <div className="card p-4"><p className="text-xs text-text-muted">Volatility (Annualized %)</p><p className="mono text-lg">{data?.volatilityAnnualized ?? '-'}</p></div>
        <div className="card p-4"><p className="text-xs text-text-muted">Max Drawdown %</p><p className="mono text-lg text-loss">{data?.drawdown?.maxDrawdownPercent ?? '-'}</p></div>
        <div className="card p-4"><p className="text-xs text-text-muted">Sample Size</p><p className="mono text-lg">{data?.sampleSize ?? 0}</p></div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-3">Risk Heatmap</h2>
        <div className="space-y-2">
          {(data?.riskHeatmap || []).map((r: any) => (
            <div key={r.symbol}>
              <div className="flex justify-between text-xs mb-1">
                <span>{r.symbol} ({r.weight}%)</span>
                <span>{r.riskScore}</span>
              </div>
              <div className="h-2 rounded-full bg-bg-secondary overflow-hidden">
                <div className="h-full bg-gradient-to-r from-profit via-warning to-loss" style={{ width: `${Math.min(100, r.riskScore)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-3">Monte Carlo (60 Days)</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div><p className="text-text-muted text-xs">Expected</p><p className="mono">{data?.monteCarlo?.expected ?? '-'}</p></div>
          <div><p className="text-text-muted text-xs">P10</p><p className="mono">{data?.monteCarlo?.p10 ?? '-'}</p></div>
          <div><p className="text-text-muted text-xs">P50</p><p className="mono">{data?.monteCarlo?.p50 ?? '-'}</p></div>
          <div><p className="text-text-muted text-xs">P90</p><p className="mono">{data?.monteCarlo?.p90 ?? '-'}</p></div>
        </div>
      </div>
    </div>
  );
}

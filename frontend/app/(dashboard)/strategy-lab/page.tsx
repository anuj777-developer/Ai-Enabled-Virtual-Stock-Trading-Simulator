'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function StrategyLabPage() {
  const [form, setForm] = useState({ symbol: 'RELIANCE.NS', period: '1y', initialCapital: 1000000, shortWindow: 10, longWindow: 30, stopLossPercent: 0, takeProfitPercent: 0 });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runBacktest = async () => {
    setLoading(true);
    try {
      const res = await api.post('/api/backtester/run', form);
      setResult(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Strategy Backtester</h1>
        <p className="text-sm text-text-secondary mt-1">Rule-based simulation with CAGR, win rate, and drawdown metrics.</p>
      </div>

      <div className="card p-4 grid md:grid-cols-4 gap-2">
        <input className="trading-input" value={form.symbol} onChange={(e) => setForm((f) => ({ ...f, symbol: e.target.value.toUpperCase() }))} placeholder="Symbol" />
        <select className="trading-input" value={form.period} onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}>
          <option value="6mo">6M</option>
          <option value="1y">1Y</option>
          <option value="2y">2Y</option>
          <option value="5y">5Y</option>
        </select>
        <input className="trading-input" type="number" value={form.shortWindow} onChange={(e) => setForm((f) => ({ ...f, shortWindow: Number(e.target.value) }))} placeholder="Short MA" />
        <input className="trading-input" type="number" value={form.longWindow} onChange={(e) => setForm((f) => ({ ...f, longWindow: Number(e.target.value) }))} placeholder="Long MA" />
        <input className="trading-input" type="number" value={form.stopLossPercent} onChange={(e) => setForm((f) => ({ ...f, stopLossPercent: Number(e.target.value) }))} placeholder="Stop Loss %" />
        <input className="trading-input" type="number" value={form.takeProfitPercent} onChange={(e) => setForm((f) => ({ ...f, takeProfitPercent: Number(e.target.value) }))} placeholder="Take Profit %" />
        <button className="px-4 py-2 rounded-lg bg-accent-blue text-white" disabled={loading} onClick={runBacktest}>{loading ? 'Running...' : 'Run Backtest'}</button>
      </div>

      {result && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="card p-4"><p className="text-xs text-text-muted">CAGR %</p><p className="mono text-lg">{result.metrics.cagrPercent}</p></div>
            <div className="card p-4"><p className="text-xs text-text-muted">Win Rate %</p><p className="mono text-lg">{result.metrics.winRatePercent}</p></div>
            <div className="card p-4"><p className="text-xs text-text-muted">Max Drawdown %</p><p className="mono text-lg text-loss">{result.metrics.maxDrawdownPercent}</p></div>
            <div className="card p-4"><p className="text-xs text-text-muted">Final Value</p><p className="mono text-lg">{result.metrics.finalValue}</p></div>
          </div>

          <div className="card p-5">
            <h2 className="font-semibold mb-3">Equity Curve</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.equityCurve}>
                  <XAxis dataKey="i" hide />
                  <YAxis tick={{ fill: '#5a5a7a', fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#4f8ef7" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

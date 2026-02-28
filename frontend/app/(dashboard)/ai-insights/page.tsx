'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function AiInsightsPage() {
  const [symbol, setSymbol] = useState('RELIANCE.NS');
  const [qty, setQty] = useState(20);
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [prediction, setPrediction] = useState<any>(null);
  const [risk, setRisk] = useState<any>(null);
  const [diversification, setDiversification] = useState<any>(null);
  const [daily, setDaily] = useState<any>(null);

  const loadAll = async () => {
    const [p, r, d, s] = await Promise.all([
      api.get(`/api/ai/prediction/${symbol}`),
      api.post('/api/ai/risk-analysis', { symbol, quantity: qty, side }),
      api.get('/api/ai/diversification'),
      api.get('/api/ai/daily-summary')
    ]);

    setPrediction(p.data.data);
    setRisk(r.data.data);
    setDiversification(d.data.data);
    setDaily(s.data.data);
  };

  useEffect(() => {
    loadAll().catch(() => undefined);
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">AI Insights</h1>
        <p className="text-sm text-text-secondary mt-1">Prediction engine, confidence score, trade risk analysis, and portfolio suggestions.</p>
      </div>

      <div className="card p-4 grid md:grid-cols-5 gap-2 items-end">
        <input className="trading-input" value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} placeholder="Symbol" />
        <input className="trading-input" type="number" value={qty} onChange={(e) => setQty(Number(e.target.value) || 1)} />
        <select className="trading-input" value={side} onChange={(e) => setSide(e.target.value as 'BUY' | 'SELL')}>
          <option value="BUY">BUY</option>
          <option value="SELL">SELL</option>
        </select>
        <button className="px-4 py-2 rounded-lg bg-accent-blue text-white" onClick={() => loadAll().catch(() => undefined)}>Refresh AI</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="text-xs text-text-muted">Price Prediction</p>
          <p className="text-lg font-semibold mt-1">{prediction?.direction || '-'}</p>
          <p className="text-sm text-text-secondary mt-1">UP: {prediction?.probabilityUp ?? '-'}% | DOWN: {prediction?.probabilityDown ?? '-'}%</p>
          <p className="text-sm text-text-secondary">Confidence: {prediction?.confidenceScore ?? '-'}%</p>
        </div>

        <div className="card p-4">
          <p className="text-xs text-text-muted">Trade Risk Analysis</p>
          <p className="text-lg font-semibold mt-1">{risk?.riskBand || '-'}</p>
          <p className="text-sm text-text-secondary mt-1">Risk Score: {risk?.riskScore ?? '-'}</p>
          <p className="text-sm text-text-secondary">VaR95: {risk?.valueAtRisk95 ?? '-'}</p>
          <p className="text-xs text-text-muted mt-2">{risk?.recommendation}</p>
        </div>
      </div>

      <div className="card p-4">
        <p className="text-xs text-text-muted">AI Diversification Suggestions</p>
        <div className="mt-2 space-y-1 text-sm text-text-secondary">
          {(diversification?.suggestions || []).map((s: string, i: number) => <p key={i}>- {s}</p>)}
        </div>
      </div>

      <div className="card p-4">
        <p className="text-xs text-text-muted">AI Daily Market Summary</p>
        <p className="font-semibold mt-1">{daily?.sentiment || '-'}</p>
        <p className="text-sm text-text-secondary mt-1">{daily?.summary}</p>
        <div className="mt-2 text-sm text-text-secondary">
          {(daily?.highlights || []).map((h: string) => <p key={h}>- {h}</p>)}
        </div>
      </div>
    </div>
  );
}

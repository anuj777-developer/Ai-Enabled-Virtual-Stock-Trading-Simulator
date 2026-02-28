'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function SocialPage() {
  const [discover, setDiscover] = useState<any[]>([]);
  const [sentimentSymbol, setSentimentSymbol] = useState('RELIANCE.NS');
  const [sentiment, setSentiment] = useState<any>(null);
  const [copyForm, setCopyForm] = useState({ leaderId: '', symbol: 'RELIANCE.NS', quantity: 5 });
  const [publicEnabled, setPublicEnabled] = useState(true);

  const load = async () => {
    const [d, s] = await Promise.all([
      api.get('/api/social/discover'),
      api.get(`/api/social/sentiment/${sentimentSymbol}`)
    ]);
    setDiscover(d.data.data || []);
    setSentiment(s.data.data || null);
  };

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  const follow = async (id: string) => {
    await api.post(`/api/social/follow/${id}`);
    await load();
  };

  const copyTrade = async () => {
    await api.post('/api/social/copy-trade', copyForm);
  };

  const vote = async (v: 'BULLISH' | 'BEARISH') => {
    await api.post(`/api/social/sentiment/${sentimentSymbol}`, { vote: v });
    await load();
  };

  const updatePublic = async () => {
    await api.patch('/api/social/public-portfolio', { enabled: publicEnabled });
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Social Trading</h1>
        <p className="text-sm text-text-secondary mt-1">Follow traders, view public portfolios, copy trade simulation, and community sentiment.</p>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-3">Discover Traders</h2>
        <div className="space-y-2">
          {discover.map((u) => (
            <div key={u.userId} className="flex items-center justify-between p-3 rounded-lg bg-bg-secondary border border-border-primary">
              <div>
                <p className="font-semibold">{u.name}</p>
                <p className="text-xs text-text-muted">Followers: {u.followerCount} | Reputation: {u.reputationScore}</p>
              </div>
              <button className="px-3 py-1.5 rounded-lg border border-border-primary" onClick={() => follow(u.userId)}>Follow</button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <div className="card p-4 space-y-2">
          <h2 className="font-semibold">Copy Trade</h2>
          <input className="trading-input" placeholder="Leader User ID" value={copyForm.leaderId} onChange={(e) => setCopyForm((f) => ({ ...f, leaderId: e.target.value }))} />
          <input className="trading-input" placeholder="Symbol" value={copyForm.symbol} onChange={(e) => setCopyForm((f) => ({ ...f, symbol: e.target.value.toUpperCase() }))} />
          <input className="trading-input" type="number" min={1} value={copyForm.quantity} onChange={(e) => setCopyForm((f) => ({ ...f, quantity: Number(e.target.value) }))} />
          <button className="px-3 py-2 rounded-lg bg-accent-blue text-white" onClick={copyTrade}>Execute Copy Trade</button>
        </div>

        <div className="card p-4 space-y-2">
          <h2 className="font-semibold">Community Sentiment</h2>
          <div className="flex gap-2">
            <input className="trading-input" value={sentimentSymbol} onChange={(e) => setSentimentSymbol(e.target.value.toUpperCase())} />
            <button className="px-3 py-2 rounded-lg border border-border-primary" onClick={() => load().catch(() => undefined)}>Load</button>
          </div>
          <p className="text-sm text-text-secondary">Bullish: {sentiment?.bullishPercent ?? 0}% | Bearish: {sentiment?.bearishPercent ?? 0}%</p>
          <div className="flex gap-2">
            <button className="px-3 py-2 rounded-lg border border-profit/50 text-profit" onClick={() => vote('BULLISH')}>Vote Bullish</button>
            <button className="px-3 py-2 rounded-lg border border-loss/50 text-loss" onClick={() => vote('BEARISH')}>Vote Bearish</button>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-2">Public Portfolio</h2>
        <div className="flex items-center gap-2">
          <input type="checkbox" checked={publicEnabled} onChange={(e) => setPublicEnabled(e.target.checked)} />
          <span className="text-sm text-text-secondary">Allow other users to view my portfolio</span>
          <button className="px-3 py-1.5 rounded-lg border border-border-primary" onClick={updatePublic}>Save</button>
        </div>
      </div>
    </div>
  );
}

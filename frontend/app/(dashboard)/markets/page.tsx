'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';

export default function MarketsPage() {
  const [stocks, setStocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState<'all' | 'gainers' | 'losers'>('all');

  useEffect(() => {
    setLoading(true);
    api.get('/api/stocks/popular')
      .then((res) => setStocks(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let rows = [...stocks];

    if (query.trim()) {
      const q = query.toLowerCase();
      rows = rows.filter((s) =>
        String(s.symbol || '').toLowerCase().includes(q) ||
        String(s.companyName || '').toLowerCase().includes(q)
      );
    }

    if (segment === 'gainers') rows = rows.filter((s) => (s.changePercent || 0) >= 0);
    if (segment === 'losers') rows = rows.filter((s) => (s.changePercent || 0) < 0);

    return rows.sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0));
  }, [stocks, query, segment]);

  return (
    <div className="p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Market Place</h1>
          <p className="text-sm text-text-secondary">Live watch of popular NSE instruments.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              id="markets-search"
              name="marketsSearch"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search symbol or company"
              className="trading-input pl-9 min-w-[220px]"
            />
          </div>

          <div className="flex bg-bg-secondary border border-border-primary rounded-lg p-1">
            {(['all', 'gainers', 'losers'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSegment(s)}
                className={`px-3 py-1.5 text-xs rounded-md capitalize ${segment === s ? 'bg-accent-blue text-white' : 'text-text-muted'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-36 rounded-xl skeleton" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold">No stocks found</p>
          <p className="text-sm text-text-secondary mt-1">Try a different search or segment.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const up = (s.changePercent || 0) >= 0;
            return (
              <Link key={s.symbol} href={`/stock/${s.symbol}`} className="card p-4 hover:border-border-secondary">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{s.symbol}</p>
                    <p className="text-text-secondary text-sm truncate">{s.companyName}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-md border ${up ? 'text-profit border-profit/30 bg-profit/10' : 'text-loss border-loss/30 bg-loss/10'}`}>
                    {up ? 'Bullish' : 'Bearish'}
                  </span>
                </div>

                <p className="mono text-xl mt-3">{formatCurrency(s.price)}</p>

                <div className={`mono mt-1 text-sm inline-flex items-center gap-1 ${up ? 'text-profit' : 'text-loss'}`}>
                  {up ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {up ? '+' : ''}{(s.changePercent || 0).toFixed(2)}%
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

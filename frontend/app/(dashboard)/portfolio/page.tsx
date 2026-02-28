'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';
import { usePortfolioStore } from '@/store/portfolioStore';

type SortKey = 'symbol' | 'quantity' | 'averageBuyPrice' | 'currentPrice' | 'profitLoss';

export default function PortfolioPage() {
  const [data, setData] = useState<any>(null);
  const [sortKey, setSortKey] = useState<SortKey>('profitLoss');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const refreshKey = usePortfolioStore((s) => s.refreshKey);

  useEffect(() => {
    api.get('/api/portfolio').then((res) => setData(res.data.data)).catch(() => undefined);
  }, [refreshKey]);

  const rows = useMemo(() => {
    const holdings = [...(data?.holdings || [])];
    holdings.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const comp = typeof av === 'string' ? String(av).localeCompare(String(bv)) : Number(av) - Number(bv);
      return sortDir === 'asc' ? comp : -comp;
    });
    return holdings;
  }, [data, sortDir, sortKey]);

  const setSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortKey(key);
    setSortDir('desc');
  };

  const header = (label: string, key: SortKey, align: 'left' | 'right' = 'left') => (
    <button
      onClick={() => setSort(key)}
      className={`inline-flex items-center gap-1 ${align === 'right' ? 'ml-auto' : ''}`}
      type="button"
    >
      {label}
      <ArrowDownUp className="w-3.5 h-3.5" />
    </button>
  );

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Portfolio</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="card p-4">
          <p className="text-xs text-text-muted">Initial Balance</p>
          <p className="mono text-lg">{formatCurrency(data?.initialBalance || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-text-muted">Cash Balance</p>
          <p className="mono text-lg">{formatCurrency(data?.cashBalance || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-text-muted">Net Worth</p>
          <p className="mono text-lg">{formatCurrency(data?.netWorth || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-text-muted">Overall P&L</p>
          <p className={`mono text-lg ${(data?.overallProfitLoss || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
            {formatCurrency(data?.overallProfitLoss || 0)}
          </p>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="trading-table text-sm">
          <thead>
            <tr>
              <th>{header('Symbol', 'symbol')}</th>
              <th className="text-right">{header('Qty', 'quantity', 'right')}</th>
              <th className="text-right">{header('Avg', 'averageBuyPrice', 'right')}</th>
              <th className="text-right">{header('LTP', 'currentPrice', 'right')}</th>
              <th className="text-right">{header('P&L', 'profitLoss', 'right')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((h: any) => (
              <tr key={h.symbol}>
                <td>{h.symbol}</td>
                <td className="text-right mono">{h.quantity}</td>
                <td className="text-right mono">{formatCurrency(h.averageBuyPrice)}</td>
                <td className="text-right mono">{formatCurrency(h.currentPrice)}</td>
                <td className={`text-right mono ${h.profitLoss >= 0 ? 'text-profit' : 'text-loss'}`}>{formatCurrency(h.profitLoss)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

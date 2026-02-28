'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatPercent } from '@/lib/formatters';
import { useAuthStore } from '@/store/authStore';
import { usePortfolioStore } from '@/store/portfolioStore';

export default function ProfilePage() {
  const { user, logout } = useAuthStore();
  const [summary, setSummary] = useState<any>(null);
  const refreshKey = usePortfolioStore((s) => s.refreshKey);

  useEffect(() => {
    api.get('/api/portfolio/summary').then((res) => setSummary(res.data.data)).catch(() => undefined);
  }, [refreshKey]);

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold mb-4">Profile</h1>
      <div className="card p-5 max-w-xl space-y-2">
        <p><span className="text-text-muted">Name:</span> {user?.name}</p>
        <p><span className="text-text-muted">Email:</span> {user?.email}</p>
        <p><span className="text-text-muted">Initial Balance:</span> {formatCurrency(user?.initialBalance || 0)}</p>
        <p><span className="text-text-muted">Cash Balance:</span> {formatCurrency(summary?.cashBalance ?? user?.virtualBalance ?? 0)}</p>
        <p><span className="text-text-muted">Net Worth:</span> {formatCurrency(summary?.netWorth || 0)}</p>
        <p>
          <span className="text-text-muted">Overall P&L:</span>{' '}
          <span className={(summary?.overallProfitLoss || 0) >= 0 ? 'text-profit' : 'text-loss'}>
            {formatCurrency(summary?.overallProfitLoss || 0)} ({formatPercent(summary?.overallProfitLossPercent || 0)})
          </span>
        </p>
        <button className="px-4 py-2 rounded-lg border border-border-primary" onClick={logout}>Logout</button>
      </div>
    </div>
  );
}

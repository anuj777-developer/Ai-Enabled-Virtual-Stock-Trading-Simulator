'use client';

import { useEffect, useState } from 'react';
import GlowCard from '@/components/ui/GlowCard';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';

export default function LeaderboardPage() {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    api.get('/api/leaderboard').then((r) => setRows(r.data.data || [])).catch(() => undefined);
  }, []);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div className="text-center">
        <h1 className="text-3xl font-black gradient-text">Leaderboard</h1>
        <p className="text-sm text-text-secondary mt-1">Top traders by portfolio performance</p>
      </div>

      <GlowCard className="p-5">
        <div className="space-y-3">
          {rows.map((r, i) => {
            const rank = i + 1;
            const medal = rank === 1 ? 'Gold' : rank === 2 ? 'Silver' : rank === 3 ? 'Bronze' : `#${rank}`;
            const up = (r.returnPercent || 0) >= 0;
            return (
              <div key={r.userId} className="p-4 rounded-xl border border-border-primary bg-bg-secondary flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-md border ${rank === 1 ? 'text-yellow-300 border-yellow-500/40' : rank === 2 ? 'text-gray-300 border-gray-400/40' : rank === 3 ? 'text-amber-500 border-amber-500/40' : 'text-text-muted border-border-primary'}`}>{medal}</span>
                  <div>
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-xs text-text-muted">Portfolio {formatCurrency(r.totalValue || 0)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`mono font-bold ${up ? 'text-profit' : 'text-loss'}`}>{up ? '+' : ''}{(r.returnPercent || 0).toFixed(2)}%</p>
                  <p className={`mono text-xs ${up ? 'text-profit' : 'text-loss'}`}>{up ? '+' : ''}{formatCurrency(r.profitLoss || 0)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </GlowCard>
    </div>
  );
}

'use client';

import { LucideIcon, TrendingDown, TrendingUp } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  change?: number;
  sub?: string;
}

export default function StatCard({ title, value, icon: Icon, change, sub }: StatCardProps) {
  const isPos = (change || 0) >= 0;
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-text-muted text-sm">{title}</p>
        <div className="w-9 h-9 rounded-lg bg-bg-secondary border border-border-primary grid place-items-center">
          <Icon className="w-4 h-4 text-accent-blue" />
        </div>
      </div>
      <p className="mono text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs text-text-muted mt-1">{sub}</p>}
      {change !== undefined && (
        <div className={`text-xs mt-1 flex items-center gap-1 mono ${isPos ? 'text-profit' : 'text-loss'}`}>
          {isPos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {isPos ? '+' : ''}{change.toFixed(2)}%
        </div>
      )}
    </div>
  );
}

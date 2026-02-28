'use client';

import { useEffect, useMemo, useState } from 'react';
import { Briefcase, DollarSign, TrendingDown, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from 'recharts';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';
import StatCard from '@/components/ui/StatCard';
import GlowCard from '@/components/ui/GlowCard';

export default function DashboardPage() {
  const [portfolio, setPortfolio] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [gainers, setGainers] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/api/portfolio').then((r) => r.data.data),
      api.get('/api/portfolio/history').then((r) => r.data.data || []),
      api.get('/api/stocks/top-gainers').then((r) => r.data.data || [])
    ])
      .then(([p, h, g]) => {
        setPortfolio(p);
        setHistory(h.map((x: any) => ({ ...x, date: new Date(x.snapshotDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) })));
        setGainers(g);
      })
      .catch(() => undefined);
  }, []);

  const total = (portfolio?.netWorth || 0);
  const cash = (portfolio?.cashBalance || 0);
  const pnl = (portfolio?.totalProfitLoss || 0);
  const pnlPct = (portfolio?.totalProfitLossPercent || 0);
  const overallPnl = (portfolio?.overallProfitLoss || 0);
  const overallPnlPct = (portfolio?.overallProfitLossPercent || 0);

  const pieData = useMemo(() => {
    return (portfolio?.holdings || []).slice(0, 6).map((h: any) => ({ name: h.symbol.replace('.NS', ''), value: h.currentValue }));
  }, [portfolio]);

  const colors = ['#4f8ef7', '#7c3aed', '#06b6d4', '#22c55e', '#f59e0b', '#ef4444'];

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">
      <div className="animated-bg" />

      <div>
        <h1 className="text-2xl font-bold">Trading Dashboard</h1>
        <p className="text-sm text-text-secondary mt-1">Live overview of portfolio performance and market movers.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Net Worth" value={formatCurrency(total)} icon={DollarSign} change={overallPnlPct} sub="Cash + holdings" />
        <StatCard title="Cash Balance" value={formatCurrency(cash)} icon={Briefcase} sub="Available to trade" />
        <StatCard title="Invested Value" value={formatCurrency(portfolio?.totalInvestedValue || 0)} icon={Briefcase} sub={`${portfolio?.holdings?.length || 0} holdings`} />
        <StatCard title="Unrealized P&L" value={formatCurrency(pnl)} icon={pnl >= 0 ? TrendingUp : TrendingDown} change={pnlPct} />
        <StatCard title="Overall P&L" value={formatCurrency(overallPnl)} icon={overallPnl >= 0 ? TrendingUp : TrendingDown} change={overallPnlPct} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <GlowCard className="xl:col-span-2 p-5" glow="blue">
          <h2 className="font-semibold mb-4">Portfolio Growth</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="pv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f8ef7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#4f8ef7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,30,58,0.8)" />
                <XAxis dataKey="date" tick={{ fill: '#5a5a7a', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#5a5a7a', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v: any) => formatCurrency(Number(v || 0))} />
                <Area dataKey="totalValue" stroke="#4f8ef7" fill="url(#pv)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlowCard>

        <GlowCard className="p-5">
          <h2 className="font-semibold mb-4">Allocation</h2>
          {pieData.length > 0 ? (
            <>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} innerRadius={55} outerRadius={82} dataKey="value" paddingAngle={3}>
                      {pieData.map((_: any, i: number) => <Cell key={i} fill={colors[i % colors.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2">
                {pieData.map((p: any, i: number) => (
                  <div key={p.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: colors[i % colors.length] }} />
                      <span className="text-text-secondary">{p.name}</span>
                    </div>
                    <span className="mono">{formatCurrency(p.value)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-text-muted text-sm">No holdings yet.</p>
          )}
        </GlowCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <GlowCard className="xl:col-span-2 p-5">
          <h2 className="font-semibold mb-3">Holdings</h2>
          <div className="overflow-x-auto">
            <table className="trading-table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Avg</th>
                  <th className="text-right">LTP</th>
                  <th className="text-right">P&L</th>
                </tr>
              </thead>
              <tbody>
                {(portfolio?.holdings || []).slice(0, 6).map((h: any) => (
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
        </GlowCard>

        <GlowCard className="p-5" glow="green">
          <h2 className="font-semibold mb-3">Top Gainers</h2>
          <div className="space-y-2">
            {gainers.slice(0, 6).map((s: any) => (
              <div key={s.symbol} className="flex items-center justify-between p-2 rounded-lg bg-bg-secondary border border-border-primary">
                <div>
                  <p className="text-sm font-semibold">{s.symbol.replace('.NS', '')}</p>
                  <p className="text-xs text-text-muted">{formatCurrency(s.price)}</p>
                </div>
                <p className="mono text-profit">+{(s.changePercent || 0).toFixed(2)}%</p>
              </div>
            ))}
          </div>
        </GlowCard>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

const defaultForm = {
  symbol: 'RELIANCE.NS',
  side: 'BUY',
  orderType: 'LIMIT',
  quantity: 10,
  limitPrice: 0,
  stopPrice: 0,
  trailPercent: 1.5,
  partialClosePercent: 50,
  maxSlippageBps: 20
};

export default function AdvancedTradingPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [form, setForm] = useState<any>(defaultForm);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const loadOrders = async () => {
    const res = await api.get('/api/advanced-trading/orders');
    setOrders(res.data.data || []);
  };

  useEffect(() => {
    loadOrders().catch(() => undefined);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const payload: Record<string, unknown> = {
        symbol: form.symbol,
        side: form.side,
        orderType: form.orderType,
        quantity: Number(form.quantity),
        maxSlippageBps: Number(form.maxSlippageBps)
      };

      if (form.orderType === 'LIMIT') payload.limitPrice = Number(form.limitPrice);
      if (form.orderType === 'STOP_LOSS') payload.stopPrice = Number(form.stopPrice);
      if (form.orderType === 'TRAILING_STOP') payload.trailPercent = Number(form.trailPercent);
      if (form.side === 'SELL') payload.partialClosePercent = Number(form.partialClosePercent);

      await api.post('/api/advanced-trading/orders', payload);
      setMessage('Advanced order placed successfully');
      await loadOrders();
    } catch (error: any) {
      setMessage(error?.response?.data?.message || 'Unable to place order');
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async (orderId: string) => {
    await api.delete(`/api/advanced-trading/orders/${orderId}`);
    await loadOrders();
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Advanced Order Engine</h1>
        <p className="text-sm text-text-secondary mt-1">Limit, stop-loss, trailing stop, partial close, and slippage-aware simulation.</p>
      </div>

      <form onSubmit={submit} className="card p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
        <input className="trading-input" value={form.symbol} onChange={(e) => setForm((f: any) => ({ ...f, symbol: e.target.value.toUpperCase() }))} placeholder="Symbol" />
        <select className="trading-input" value={form.side} onChange={(e) => setForm((f: any) => ({ ...f, side: e.target.value }))}>
          <option value="BUY">BUY</option>
          <option value="SELL">SELL</option>
        </select>
        <select className="trading-input" value={form.orderType} onChange={(e) => setForm((f: any) => ({ ...f, orderType: e.target.value }))}>
          <option value="LIMIT">LIMIT</option>
          <option value="STOP_LOSS">STOP_LOSS</option>
          <option value="TRAILING_STOP">TRAILING_STOP</option>
          <option value="MARKET">MARKET</option>
        </select>

        <input className="trading-input" type="number" min={1} value={form.quantity} onChange={(e) => setForm((f: any) => ({ ...f, quantity: Number(e.target.value) }))} placeholder="Quantity" />

        {form.orderType === 'LIMIT' && <input className="trading-input" type="number" step="0.01" value={form.limitPrice} onChange={(e) => setForm((f: any) => ({ ...f, limitPrice: Number(e.target.value) }))} placeholder="Limit Price" />}
        {form.orderType === 'STOP_LOSS' && <input className="trading-input" type="number" step="0.01" value={form.stopPrice} onChange={(e) => setForm((f: any) => ({ ...f, stopPrice: Number(e.target.value) }))} placeholder="Stop Price" />}
        {form.orderType === 'TRAILING_STOP' && <input className="trading-input" type="number" step="0.1" value={form.trailPercent} onChange={(e) => setForm((f: any) => ({ ...f, trailPercent: Number(e.target.value) }))} placeholder="Trail %" />}

        <input className="trading-input" type="number" step="1" value={form.maxSlippageBps} onChange={(e) => setForm((f: any) => ({ ...f, maxSlippageBps: Number(e.target.value) }))} placeholder="Max Slippage Bps" />
        {form.side === 'SELL' && <input className="trading-input" type="number" min={1} max={100} value={form.partialClosePercent} onChange={(e) => setForm((f: any) => ({ ...f, partialClosePercent: Number(e.target.value) }))} placeholder="Partial Close %" />}

        <button disabled={loading} className="px-4 py-2 rounded-lg bg-accent-blue text-white">{loading ? 'Placing...' : 'Place Advanced Order'}</button>
      </form>

      {message && <p className="text-sm text-text-secondary">{message}</p>}

      <div className="card p-5 overflow-x-auto">
        <h2 className="font-semibold mb-3">Order Book</h2>
        <table className="trading-table text-sm">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Side</th>
              <th>Type</th>
              <th>Status</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Exec</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o._id}>
                <td>{o.symbol}</td>
                <td className={o.side === 'BUY' ? 'text-profit' : 'text-loss'}>{o.side}</td>
                <td>{o.orderType}</td>
                <td>{o.status}</td>
                <td className="text-right mono">{o.quantity}</td>
                <td className="text-right mono">{o.executedPrice ? Number(o.executedPrice).toFixed(2) : '-'}</td>
                <td className="text-right">
                  {['OPEN', 'TRIGGERED'].includes(o.status) ? (
                    <button onClick={() => cancelOrder(o._id)} className="px-2 py-1 rounded border border-border-primary text-xs">Cancel</button>
                  ) : (
                    <span className="text-text-muted text-xs">-</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

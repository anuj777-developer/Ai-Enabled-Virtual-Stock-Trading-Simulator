'use client';

import { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { api } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';

type TapeRow = {
  symbol: string;
  price: number;
  changePercent: number;
};

type TickPoint = {
  ts: number;
  label: string;
  price: number;
};

const DEFAULT_TAPE_SYMBOLS = ['^NSEI', '^BSESN', '^NSEBANK', 'RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS'];

export default function ProTerminalPage() {
  const socket = useSocket();
  const [symbol, setSymbol] = useState('RELIANCE.NS');
  const [quantity, setQuantity] = useState(10);
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [indicators, setIndicators] = useState<any>(null);
  const [prediction, setPrediction] = useState<any>(null);
  const [risk, setRisk] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [backtest, setBacktest] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [sparkline, setSparkline] = useState<TickPoint[]>([]);
  const [tape, setTape] = useState<TapeRow[]>([]);
  const [orderForm, setOrderForm] = useState({
    orderType: 'LIMIT',
    limitPrice: 0,
    stopPrice: 0,
    trailPercent: 1.5,
    partialClosePercent: 50,
    maxSlippageBps: 20
  });

  const subscribedSymbols = useMemo(() => {
    const merged = [...DEFAULT_TAPE_SYMBOLS, symbol.toUpperCase()];
    return [...new Set(merged.filter(Boolean))];
  }, [symbol]);

  const pushSpark = (price: number) => {
    const now = new Date();
    const point: TickPoint = {
      ts: now.getTime(),
      label: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      price
    };

    setSparkline((prev) => [...prev.slice(-59), point]);
  };

  const loadTape = async () => {
    const [overview, popular] = await Promise.all([
      api.get('/api/stocks/market-overview'),
      api.get('/api/stocks/popular')
    ]);

    const rows: TapeRow[] = [...(overview.data.data || []), ...(popular.data.data || [])]
      .map((x: any) => ({
        symbol: String(x.symbol || '').toUpperCase(),
        price: Number(x.price || 0),
        changePercent: Number(x.changePercent || 0)
      }))
      .filter((x: TapeRow) => x.symbol);

    const uniq = new Map<string, TapeRow>();
    rows.forEach((r) => {
      if (!uniq.has(r.symbol)) uniq.set(r.symbol, r);
    });

    const selected = subscribedSymbols.map((s) => uniq.get(s)).filter((x): x is TapeRow => Boolean(x));
    setTape(selected);
  };

  const refreshAll = async () => {
    setLoading(true);
    try {
      const [i, p, r, o, q] = await Promise.all([
        api.get(`/api/indicators/${symbol}?period=3mo`),
        api.get(`/api/ai/prediction/${symbol}`),
        api.post('/api/ai/risk-analysis', { symbol, quantity, side }),
        api.get('/api/advanced-trading/orders'),
        api.get(`/api/stocks/quote/${symbol}`)
      ]);

      setIndicators(i.data.data);
      setPrediction(p.data.data);
      setRisk(r.data.data);
      setOrders(o.data.data || []);

      const quotePrice = Number(q.data.data?.price || 0);
      if (quotePrice > 0) {
        setLivePrice(quotePrice);
        pushSpark(quotePrice);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSparkline([]);
    refreshAll().catch(() => undefined);
  }, [symbol]);

  useEffect(() => {
    loadTape().catch(() => undefined);
  }, [symbol]);

  useEffect(() => {
    if (!socket.connected) socket.connect();
    socket.emit('subscribe_quotes', subscribedSymbols);

    const onTick = (payload: { symbol: string; price: number; changePercent: number; ts: number }) => {
      const sym = String(payload.symbol || '').toUpperCase();
      const px = Number(payload.price || 0);
      if (!sym || px <= 0) return;

      setTape((prev) => {
        const idx = prev.findIndex((x) => x.symbol === sym);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], price: px, changePercent: Number(payload.changePercent || 0) };
          return next;
        }

        if (subscribedSymbols.includes(sym)) {
          return [...prev, { symbol: sym, price: px, changePercent: Number(payload.changePercent || 0) }];
        }
        return prev;
      });

      if (sym === symbol.toUpperCase()) {
        setLivePrice(px);
        pushSpark(px);
      }
    };

    socket.on('quote_tick', onTick);

    const fallback = setInterval(async () => {
      try {
        const q = await api.get(`/api/stocks/quote/${symbol}`);
        const px = Number(q.data.data?.price || 0);
        if (px > 0) {
          setLivePrice(px);
          pushSpark(px);
        }
      } catch {
      }

      loadTape().catch(() => undefined);
    }, 30000);

    return () => {
      clearInterval(fallback);
      socket.emit('unsubscribe_quotes', subscribedSymbols);
      socket.off('quote_tick', onTick);
    };
  }, [socket, subscribedSymbols, symbol]);

  const placeOrder = async () => {
    const payload: Record<string, unknown> = {
      symbol,
      side,
      orderType: orderForm.orderType,
      quantity,
      maxSlippageBps: Number(orderForm.maxSlippageBps)
    };

    if (orderForm.orderType === 'LIMIT') payload.limitPrice = Number(orderForm.limitPrice);
    if (orderForm.orderType === 'STOP_LOSS') payload.stopPrice = Number(orderForm.stopPrice);
    if (orderForm.orderType === 'TRAILING_STOP') payload.trailPercent = Number(orderForm.trailPercent);
    if (side === 'SELL') payload.partialClosePercent = Number(orderForm.partialClosePercent);

    await api.post('/api/advanced-trading/orders', payload);
    await refreshAll();
  };

  const runBacktest = async () => {
    const res = await api.post('/api/backtester/run', {
      symbol,
      period: '1y',
      shortWindow: 10,
      longWindow: 30,
      stopLossPercent: 2,
      takeProfitPercent: 4,
      initialCapital: 1000000
    });
    setBacktest(res.data.data);
  };

  return (
    <div className="px-6 pb-6 pt-0 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">TradeSim PRO Terminal</h1>
          <p className="text-sm text-text-secondary mt-1">Unified execution desk for indicators, AI signal, advanced orders, and strategy backtests.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input className="trading-input min-w-[180px]" value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} />
          <input className="trading-input w-28" type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value) || 1)} />
          <select className="trading-input w-28" value={side} onChange={(e) => setSide(e.target.value as 'BUY' | 'SELL')}>
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
          </select>
          <button className="px-4 py-2 rounded-lg bg-accent-blue text-white" onClick={() => refreshAll().catch(() => undefined)} disabled={loading}>{loading ? 'Syncing...' : 'Sync'}</button>
        </div>
      </div>

      <div className="card p-3 overflow-hidden">
        <div className="animate-marquee whitespace-nowrap text-xs">
          {tape.map((t) => (
            <span key={t.symbol} className="mr-8 inline-flex items-center gap-1">
              <span className="text-text-muted">{t.symbol}</span>
              <span className="mono">{t.price.toFixed(2)}</span>
              <span className={t.changePercent >= 0 ? 'text-profit mono' : 'text-loss mono'}>{t.changePercent >= 0 ? '+' : ''}{t.changePercent.toFixed(2)}%</span>
            </span>
          ))}
        </div>
      </div>

      <div className="card p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold">Live Mini Chart</h2>
          <p className="mono text-lg">{livePrice ? livePrice.toFixed(2) : '-'}</p>
        </div>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkline}>
              <defs>
                <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f8ef7" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#4f8ef7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <YAxis hide domain={['auto', 'auto']} />
              <Tooltip formatter={(v: any) => Number(v).toFixed(2)} labelFormatter={(l: any) => String(l)} />
              <Area type="monotone" dataKey="price" stroke="#4f8ef7" fill="url(#spark)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="card p-4">
          <h2 className="font-semibold mb-2">Technical Indicators</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <p>RSI: <span className="mono">{indicators?.latest?.rsi?.toFixed?.(2) ?? '-'}</span></p>
            <p>VWAP: <span className="mono">{indicators?.latest?.vwap?.toFixed?.(2) ?? '-'}</span></p>
            <p>EMA: <span className="mono">{indicators?.latest?.ema?.toFixed?.(2) ?? '-'}</span></p>
            <p>SMA: <span className="mono">{indicators?.latest?.sma?.toFixed?.(2) ?? '-'}</span></p>
            <p>MACD H: <span className="mono">{indicators?.latest?.macd?.histogram?.toFixed?.(4) ?? '-'}</span></p>
            <p>BB Mid: <span className="mono">{indicators?.latest?.bollinger?.middle?.toFixed?.(2) ?? '-'}</span></p>
          </div>
        </div>

        <div className="card p-4">
          <h2 className="font-semibold mb-2">AI Signal</h2>
          <p className="text-lg font-semibold">{prediction?.direction || '-'}</p>
          <p className="text-sm text-text-secondary">UP {prediction?.probabilityUp ?? '-'}% | DOWN {prediction?.probabilityDown ?? '-'}%</p>
          <p className="text-sm text-text-secondary">Confidence: {prediction?.confidenceScore ?? '-'}%</p>
          <p className="text-sm mt-2">Risk Band: <span className="mono">{risk?.riskBand ?? '-'}</span></p>
          <p className="text-sm">Risk Score: <span className="mono">{risk?.riskScore ?? '-'}</span></p>
          <p className="text-xs text-text-muted mt-2">{risk?.recommendation || ''}</p>
        </div>

        <div className="card p-4 space-y-2">
          <h2 className="font-semibold">Advanced Order Ticket</h2>
          <select className="trading-input" value={orderForm.orderType} onChange={(e) => setOrderForm((f) => ({ ...f, orderType: e.target.value }))}>
            <option value="LIMIT">LIMIT</option>
            <option value="STOP_LOSS">STOP_LOSS</option>
            <option value="TRAILING_STOP">TRAILING_STOP</option>
            <option value="MARKET">MARKET</option>
          </select>

          {orderForm.orderType === 'LIMIT' && <input className="trading-input" type="number" value={orderForm.limitPrice} onChange={(e) => setOrderForm((f) => ({ ...f, limitPrice: Number(e.target.value) }))} placeholder="Limit price" />}
          {orderForm.orderType === 'STOP_LOSS' && <input className="trading-input" type="number" value={orderForm.stopPrice} onChange={(e) => setOrderForm((f) => ({ ...f, stopPrice: Number(e.target.value) }))} placeholder="Stop price" />}
          {orderForm.orderType === 'TRAILING_STOP' && <input className="trading-input" type="number" step="0.1" value={orderForm.trailPercent} onChange={(e) => setOrderForm((f) => ({ ...f, trailPercent: Number(e.target.value) }))} placeholder="Trail %" />}

          <input className="trading-input" type="number" value={orderForm.maxSlippageBps} onChange={(e) => setOrderForm((f) => ({ ...f, maxSlippageBps: Number(e.target.value) }))} placeholder="Max slippage bps" />
          {side === 'SELL' && <input className="trading-input" type="number" min={1} max={100} value={orderForm.partialClosePercent} onChange={(e) => setOrderForm((f) => ({ ...f, partialClosePercent: Number(e.target.value) }))} placeholder="Partial close %" />}

          <button className="px-4 py-2 rounded-lg bg-accent-blue text-white" onClick={() => placeOrder().catch(() => undefined)}>Place Order</button>
          <button className="px-4 py-2 rounded-lg border border-border-primary" onClick={() => runBacktest().catch(() => undefined)}>Run Backtest</button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="card p-4 overflow-x-auto">
          <h2 className="font-semibold mb-2">Advanced Orders</h2>
          <table className="trading-table text-sm">
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Type</th>
                <th>Status</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Exec</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 10).map((o) => (
                <tr key={o._id}>
                  <td>{o.symbol}</td>
                  <td>{o.orderType}</td>
                  <td>{o.status}</td>
                  <td className="text-right mono">{o.quantity}</td>
                  <td className="text-right mono">{o.executedPrice ? Number(o.executedPrice).toFixed(2) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card p-4">
          <h2 className="font-semibold mb-2">Backtest Snapshot</h2>
          {!backtest ? (
            <p className="text-sm text-text-secondary">Run backtest from ticket to view CAGR, win rate, and drawdown.</p>
          ) : (
            <div className="space-y-1 text-sm">
              <p>Symbol: <span className="mono">{backtest.symbol}</span></p>
              <p>CAGR: <span className="mono">{backtest.metrics.cagrPercent}%</span></p>
              <p>Win Rate: <span className="mono">{backtest.metrics.winRatePercent}%</span></p>
              <p>Max Drawdown: <span className="mono text-loss">{backtest.metrics.maxDrawdownPercent}%</span></p>
              <p>Final Value: <span className="mono">{backtest.metrics.finalValue}</span></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

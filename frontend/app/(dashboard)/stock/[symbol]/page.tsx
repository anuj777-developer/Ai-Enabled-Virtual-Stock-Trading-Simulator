'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import GlowCard from '@/components/ui/GlowCard';
import { api } from '@/lib/api';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import { ToastContainer, useToast } from '@/components/ui/Toast';
import { usePortfolioStore } from '@/store/portfolioStore';
import { useAuthStore } from '@/store/authStore';

const PERIODS = ['1D', '5D', '1M', '3M', '6M', '1Y', '5Y'] as const;

export default function StockDetailPage() {
  const { symbol } = useParams<{ symbol: string }>();
  const [quote, setQuote] = useState<any>(null);
  const [hist, setHist] = useState<any[]>([]);
  const [indicators, setIndicators] = useState<any>(null);
  const [period, setPeriod] = useState<typeof PERIODS[number]>('1M');
  const [qty, setQty] = useState(1);
  const [type, setType] = useState<'BUY' | 'SELL'>('BUY');
  const [priceFlash, setPriceFlash] = useState<'price-up' | 'price-down' | ''>('');
  const prevPriceRef = useRef<number | null>(null);
  const toast = useToast();
  const triggerRefresh = usePortfolioStore((s) => s.triggerRefresh);
  const hydrateUser = useAuthStore((s) => s.hydrateUser);

  const loadQuote = () => api.get(`/api/stocks/quote/${symbol}`).then((r) => {
    const nextQuote = r.data.data;
    if (prevPriceRef.current !== null) {
      if (nextQuote.price > prevPriceRef.current) setPriceFlash('price-up');
      if (nextQuote.price < prevPriceRef.current) setPriceFlash('price-down');
      setTimeout(() => setPriceFlash(''), 450);
    }
    prevPriceRef.current = nextQuote.price;
    setQuote(nextQuote);
  });

  const loadHist = () => {
    const map: Record<string, string> = { '1D': '1d', '5D': '5d', '1M': '1mo', '3M': '3mo', '6M': '6mo', '1Y': '1y', '5Y': '5y' };
    return api.get(`/api/stocks/historical/${symbol}?period=${map[period]}`).then((r) => {
      const labelFormat: Intl.DateTimeFormatOptions =
        period === '1D'
          ? { hour: '2-digit', minute: '2-digit' }
          : period === '5D'
            ? { day: 'numeric', month: 'short', hour: '2-digit' }
            : { day: 'numeric', month: 'short' };
      const data = (Array.isArray(r.data.data) ? r.data.data : [])
        .filter((x: any) => x && Number.isFinite(Number(x.close)))
        .map((x: any) => ({
          ...x,
          d: period === '1D' || period === '5D'
            ? new Date(x.date).toLocaleString('en-IN', labelFormat)
            : new Date(x.date).toLocaleDateString('en-IN', labelFormat)
        }));
      setHist(data);
    });
  };

  useEffect(() => {
    Promise.all([
      loadQuote(),
      loadHist(),
      api.get(`/api/indicators/${symbol}?period=3mo`).then((r) => setIndicators(r.data.data)).catch(() => undefined)
    ]).catch(() => undefined);
  }, [symbol, period]);

  useEffect(() => {
    const t = setInterval(() => loadQuote().catch(() => undefined), 15000);
    return () => clearInterval(t);
  }, [symbol]);

  const net = useMemo(() => {
    const total = (quote?.price || 0) * qty;
    const brokerage = Math.min(total * 0.0003, 20);
    const stt = total * 0.001;
    const gst = brokerage * 0.18;
    const charges = brokerage + stt + gst;
    return { total, charges, net: type === 'BUY' ? total + charges : total - charges };
  }, [quote?.price, qty, type]);

  const submit = async () => {
    try {
      const endpoint = type === 'BUY' ? '/api/trade/buy' : '/api/trade/sell';
      const res = await api.post(endpoint, { symbol, quantity: qty, orderType: 'MARKET' });
      toast.success(res.data.message || 'Trade executed');
      triggerRefresh();
      hydrateUser().catch(() => undefined);
      loadQuote().catch(() => undefined);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Trade failed');
    }
  };

  const up = (quote?.change || 0) >= 0;
  const rangePercent = (() => {
    const low = Number(quote?.low52Week || 0);
    const high = Number(quote?.high52Week || 0);
    const price = Number(quote?.price || 0);
    if (!high || high <= low) return 50;
    return Math.max(0, Math.min(100, ((price - low) / (high - low)) * 100));
  })();

  return (
    <div className="p-6 space-y-5 max-w-screen-2xl mx-auto">
      <ToastContainer toasts={toast.toasts} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{symbol?.replace('.NS', '')}</h1>
          <p className="text-text-secondary">{quote?.companyName || 'Stock'}</p>
        </div>
        <div className="text-right">
          <p className={`mono text-3xl font-bold rounded px-2 ${priceFlash}`}>{formatCurrency(quote?.price || 0)}</p>
          <p className={`mono ${up ? 'text-profit' : 'text-loss'}`}>{up ? '+' : ''}{(quote?.changePercent || 0).toFixed(2)}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-5">
          <GlowCard className="p-5" glow={up ? 'green' : 'red'}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex gap-1 p-1 rounded-lg bg-bg-secondary">
                {PERIODS.map((p) => (
                  <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 rounded-md text-xs ${period === p ? 'bg-accent-blue text-white' : 'text-text-muted'}`}>
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hist}>
                  <defs>
                    <linearGradient id="st" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={up ? '#22c55e' : '#ef4444'} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={up ? '#22c55e' : '#ef4444'} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,30,58,0.8)" />
                  <XAxis dataKey="d" tick={{ fill: '#5a5a7a', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: '#5a5a7a', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v: any) => formatCurrency(Number(v || 0))} />
                  <Area type="monotone" dataKey="close" stroke={up ? '#22c55e' : '#ef4444'} fill="url(#st)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlowCard>

          <GlowCard className="p-5">
            <h2 className="font-semibold mb-4">Stock Statistics</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary"><p className="text-text-muted text-xs">Open</p><p className="mono">{formatCurrency(quote?.openPrice || 0)}</p></div>
              <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary"><p className="text-text-muted text-xs">Prev Close</p><p className="mono">{formatCurrency(quote?.previousClose || 0)}</p></div>
              <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary"><p className="text-text-muted text-xs">Day High</p><p className="mono text-profit">{formatCurrency(quote?.dayHigh || 0)}</p></div>
              <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary"><p className="text-text-muted text-xs">Day Low</p><p className="mono text-loss">{formatCurrency(quote?.dayLow || 0)}</p></div>
              <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary"><p className="text-text-muted text-xs">Market Cap</p><p className="mono">{formatNumber(quote?.marketCap || 0)}</p></div>
              <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary"><p className="text-text-muted text-xs">Volume</p><p className="mono">{formatNumber(quote?.volume || 0)}</p></div>
              <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary"><p className="text-text-muted text-xs">P/E</p><p className="mono">{Number(quote?.pe || 0).toFixed(2)}</p></div>
              <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary"><p className="text-text-muted text-xs">EPS</p><p className="mono">{Number(quote?.eps || 0).toFixed(2)}</p></div>
            </div>

            <div className="mt-4 p-3 rounded-lg bg-bg-secondary border border-border-primary">
              <div className="flex justify-between text-xs text-text-muted mb-2">
                <span>52W Low {formatCurrency(quote?.low52Week || 0)}</span>
                <span>52W High {formatCurrency(quote?.high52Week || 0)}</span>
              </div>
              <div className="relative h-2 rounded-full bg-bg-card overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-loss via-warning to-profit" />
                <span className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-bg-secondary" style={{ left: `${rangePercent}%` }} />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              <div className="p-2 rounded-md bg-bg-secondary border border-border-primary">
                <p className="text-text-muted">RSI</p>
                <p className="mono">{indicators?.latest?.rsi?.toFixed?.(2) ?? '-'}</p>
              </div>
              <div className="p-2 rounded-md bg-bg-secondary border border-border-primary">
                <p className="text-text-muted">MACD Hist</p>
                <p className="mono">{indicators?.latest?.macd?.histogram?.toFixed?.(4) ?? '-'}</p>
              </div>
              <div className="p-2 rounded-md bg-bg-secondary border border-border-primary">
                <p className="text-text-muted">VWAP</p>
                <p className="mono">{indicators?.latest?.vwap?.toFixed?.(2) ?? '-'}</p>
              </div>
              <div className="p-2 rounded-md bg-bg-secondary border border-border-primary">
                <p className="text-text-muted">EMA</p>
                <p className="mono">{indicators?.latest?.ema?.toFixed?.(2) ?? '-'}</p>
              </div>
              <div className="p-2 rounded-md bg-bg-secondary border border-border-primary">
                <p className="text-text-muted">SMA</p>
                <p className="mono">{indicators?.latest?.sma?.toFixed?.(2) ?? '-'}</p>
              </div>
              <div className="p-2 rounded-md bg-bg-secondary border border-border-primary">
                <p className="text-text-muted">BB Middle</p>
                <p className="mono">{indicators?.latest?.bollinger?.middle?.toFixed?.(2) ?? '-'}</p>
              </div>
            </div>
          </GlowCard>
        </div>

        <GlowCard className="p-5">
          <h2 className="font-semibold mb-4">Trade Panel</h2>
          <div className="flex p-1 rounded-lg bg-bg-secondary mb-4">
            <button onClick={() => setType('BUY')} className={`flex-1 py-2 rounded-md text-sm ${type === 'BUY' ? 'bg-profit text-white' : 'text-text-muted'}`}>BUY</button>
            <button onClick={() => setType('SELL')} className={`flex-1 py-2 rounded-md text-sm ${type === 'SELL' ? 'bg-loss text-white' : 'text-text-muted'}`}>SELL</button>
          </div>

          <label className="text-xs text-text-muted">Quantity</label>
          <input id="stock-order-quantity" name="orderQuantity" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="trading-input mt-1 mb-4" />

          <div className="p-3 rounded-lg bg-bg-secondary border border-border-primary text-sm space-y-1 mb-4">
            <div className="flex justify-between"><span className="text-text-muted">Stock value</span><span className="mono">{formatCurrency(net.total)}</span></div>
            <div className="flex justify-between"><span className="text-text-muted">Charges</span><span className="mono">{formatCurrency(net.charges)}</span></div>
            <div className="flex justify-between border-t border-border-primary pt-1"><span>{type === 'BUY' ? 'Total Cost' : 'You Receive'}</span><span className="mono font-semibold">{formatCurrency(net.net)}</span></div>
          </div>

          <button onClick={submit} className={`w-full py-3 ${type === 'BUY' ? 'btn-buy' : 'btn-sell'}`}>{type} {qty} Shares</button>
        </GlowCard>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { BellRing, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';
import { ToastContainer, useToast } from '@/components/ui/Toast';
import { useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';

export default function WatchlistPage() {
  const socket = useSocket();
  const user = useAuthStore((s) => s.user);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [addSymbol, setAddSymbol] = useState('');
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [alertDrafts, setAlertDrafts] = useState<Record<string, string>>({});
  const toast = useToast();

  const load = () => {
    setLoading(true);
    api.get('/api/watchlist')
      .then((res) => {
        const rows = res.data.data || [];
        setItems(rows);
        const drafts: Record<string, string> = {};
        rows.forEach((r: any) => {
          drafts[r.symbol] = r.alertPrice ? String(r.alertPrice) : '';
        });
        setAlertDrafts(drafts);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!user?._id) return;

    if (!socket.connected) socket.connect();
    socket.emit('join_user_room', String(user._id));

    const onAlert = (payload: { symbol: string; currentPrice: number; alertPrice: number; direction: 'UP' | 'DOWN' }) => {
      const arrow = payload.direction === 'UP' ? 'above' : 'below';
      toast.success(`${payload.symbol} crossed ${arrow} alert ${formatCurrency(payload.alertPrice)} at ${formatCurrency(payload.currentPrice)}`);
    };

    socket.on('watchlist_alert_triggered', onAlert);
    return () => {
      socket.off('watchlist_alert_triggered', onAlert);
    };
  }, [socket, toast.success, user?._id]);

  const rows = useMemo(() => {
    let filtered = items;

    if (query.trim()) {
      const q = query.toLowerCase();
      filtered = filtered.filter((i) =>
        String(i.symbol || '').toLowerCase().includes(q) ||
        String(i.companyName || '').toLowerCase().includes(q)
      );
    }

    if (alertsOnly) filtered = filtered.filter((i) => Number(i.alertPrice || 0) > 0);

    return filtered;
  }, [items, query, alertsOnly]);

  const remove = async (symbol: string) => {
    try {
      await api.delete(`/api/watchlist/${symbol}`);
      toast.success(`${symbol} removed from watchlist`);
      setItems((prev) => prev.filter((i) => i.symbol !== symbol));
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to remove from watchlist');
    }
  };

  const saveAlert = async (symbol: string) => {
    const raw = (alertDrafts[symbol] || '').trim();

    try {
      if (!raw) {
        await api.patch(`/api/watchlist/${symbol}/alert`, { alertPrice: null });
        setItems((prev) => prev.map((i) => i.symbol === symbol ? { ...i, alertPrice: undefined } : i));
        toast.success(`Alert cleared for ${symbol}`);
        return;
      }

      const value = Number(raw);
      if (!Number.isFinite(value) || value <= 0) {
        toast.error('Alert price must be greater than 0');
        return;
      }

      await api.patch(`/api/watchlist/${symbol}/alert`, { alertPrice: value });
      setItems((prev) => prev.map((i) => i.symbol === symbol ? { ...i, alertPrice: value } : i));
      toast.success(`Alert updated for ${symbol}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to update alert');
    }
  };

  const addToWatchlist = async () => {
    const raw = addSymbol.trim().toUpperCase();
    if (!raw) {
      toast.error('Enter a symbol');
      return;
    }

    const symbol = raw.includes('.') || raw.startsWith('^') ? raw : `${raw}.NS`;
    try {
      await api.post('/api/watchlist/add', { symbol });
      toast.success(`${symbol} added to watchlist`);
      setAddSymbol('');
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to add stock to watchlist');
    }
  };

  return (
    <div className="p-6 space-y-4">
      <ToastContainer toasts={toast.toasts} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Watchlist</h1>
          <p className="text-sm text-text-secondary">Track symbols and define price alerts.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            className="trading-input min-w-[180px]"
            placeholder="Add symbol (e.g. TCS)"
            value={addSymbol}
            onChange={(e) => setAddSymbol(e.target.value)}
          />
          <button
            onClick={addToWatchlist}
            className="px-3 py-2 text-sm rounded-lg border border-border-primary bg-bg-secondary hover:border-border-secondary"
          >
            Add
          </button>
          <input
            className="trading-input min-w-[220px]"
            placeholder="Filter watchlist"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            onClick={() => setAlertsOnly((v) => !v)}
            className={`px-3 py-2 text-sm rounded-lg border inline-flex items-center gap-2 ${alertsOnly ? 'border-accent-blue text-accent-blue bg-accent-blue/10' : 'border-border-primary text-text-secondary bg-bg-secondary'}`}
          >
            <BellRing className="w-4 h-4" /> Alerts Only
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-20 rounded-xl skeleton" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold">Watchlist is empty</p>
          <p className="text-sm text-text-secondary mt-1">Add stocks from Market Place or Stock detail pages.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((i) => {
            const cp = Number(i.quote?.changePercent || 0);
            const up = cp >= 0;
            return (
              <div key={i.symbol} className="card p-3 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{i.symbol}</p>
                  <p className="text-sm text-text-secondary truncate">{i.companyName}</p>
                </div>

                <div className="text-right min-w-[120px]">
                  <p className="mono">{formatCurrency(Number(i.quote?.price || 0))}</p>
                  <p className={`mono text-xs ${up ? 'text-profit' : 'text-loss'}`}>{up ? '+' : ''}{cp.toFixed(2)}%</p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    className="trading-input w-32"
                    placeholder="Alert price"
                    value={alertDrafts[i.symbol] || ''}
                    onChange={(e) => setAlertDrafts((prev) => ({ ...prev, [i.symbol]: e.target.value }))}
                  />
                  <button
                    onClick={() => saveAlert(i.symbol)}
                    className="px-3 py-2 rounded-lg border border-border-primary bg-bg-secondary hover:border-border-secondary text-sm"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => remove(i.symbol)}
                    className="p-2 rounded-lg border border-border-primary text-text-muted hover:text-loss hover:border-loss/40"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

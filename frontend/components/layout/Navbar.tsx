'use client';

import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';
import { useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';

export default function Navbar() {
  const [ticker, setTicker] = useState<any[]>([]);
  const [hasUnreadAlert, setHasUnreadAlert] = useState(false);
  const [lastAlertText, setLastAlertText] = useState('');
  const socket = useSocket();
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    api.get('/api/stocks/market-overview').then((res) => setTicker(res.data.data || [])).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user?._id) return;
    if (!socket.connected) socket.connect();
    socket.emit('join_user_room', String(user._id));

    const onAlert = (payload: { symbol: string; currentPrice: number; alertPrice: number; direction: 'UP' | 'DOWN' }) => {
      setHasUnreadAlert(true);
      const arrow = payload.direction === 'UP' ? 'above' : 'below';
      setLastAlertText(`${payload.symbol} crossed ${arrow} ${formatCurrency(payload.alertPrice)}`);
    };

    socket.on('watchlist_alert_triggered', onAlert);
    return () => {
      socket.off('watchlist_alert_triggered', onAlert);
    };
  }, [socket, user?._id]);

  useEffect(() => {
    if (pathname === '/watchlist') {
      setHasUnreadAlert(false);
    }
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 bg-bg-secondary/90 backdrop-blur border-b border-border-primary">
      <div className="ticker-container h-8 flex items-center">
        <div className="flex animate-ticker min-w-max">
          {[...ticker, ...ticker].map((t, i) => (
            <div key={`${t.symbol}-${i}`} className="px-5 border-r border-border-primary text-xs">
              <span className="text-text-muted mr-1">{t.symbol}</span>
              <span className="mono mr-1">{formatCurrency(t.price || 0)}</span>
              <span className={`mono ${(t.changePercent || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>{(t.changePercent || 0).toFixed(2)}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="h-12 px-4 flex items-center justify-between">
        <p className="text-sm text-text-secondary">Professional Paper Trading Terminal</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setHasUnreadAlert(false);
              router.push('/watchlist');
            }}
            className={`relative p-2 rounded-lg border ${hasUnreadAlert ? 'border-warning/60 text-warning animate-pulse' : 'border-border-primary text-text-secondary'}`}
            title={lastAlertText || 'No new alerts'}
          >
            <BellRing className="w-4 h-4" />
            {hasUnreadAlert && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-warning" />}
          </button>
          <div className="flex items-center gap-2 text-xs text-profit">
            <span className="w-2 h-2 rounded-full bg-profit animate-pulse-dot" />
            Market Open
          </div>
        </div>
      </div>
    </header>
  );
}

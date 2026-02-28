import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useSocket } from './useSocket';

export const useStockPrice = (symbol: string) => {
  const [quote, setQuote] = useState<any>(null);
  const socket = useSocket();

  useEffect(() => {
    if (!symbol) return;
    const load = () => api.get(`/api/stocks/quote/${symbol}`).then((res) => setQuote(res.data.data));
    load();

    if (!socket.connected) socket.connect();
    socket.emit('subscribe_quotes', [symbol]);

    const onTick = (payload: { symbol: string; price: number; changePercent: number; ts: number }) => {
      if (String(payload.symbol || '').toUpperCase() !== String(symbol || '').toUpperCase()) return;
      setQuote((prev: any) => (prev ? { ...prev, price: payload.price, changePercent: payload.changePercent } : prev));
    };

    socket.on('quote_tick', onTick);
    const t = setInterval(load, 30000);

    return () => {
      clearInterval(t);
      socket.emit('unsubscribe_quotes', [symbol]);
      socket.off('quote_tick', onTick);
    };
  }, [socket, symbol]);

  return quote;
};

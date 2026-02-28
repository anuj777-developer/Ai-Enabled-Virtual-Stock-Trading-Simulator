import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export const useWatchlist = () => {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    api.get('/api/watchlist').then((res) => setItems(res.data.data || []));
  }, []);

  return items;
};

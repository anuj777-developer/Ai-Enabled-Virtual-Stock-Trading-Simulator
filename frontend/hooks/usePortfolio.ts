import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export const usePortfolio = () => {
  const [portfolio, setPortfolio] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/portfolio').then((res) => setPortfolio(res.data.data)).finally(() => setLoading(false));
  }, []);

  return { portfolio, loading };
};

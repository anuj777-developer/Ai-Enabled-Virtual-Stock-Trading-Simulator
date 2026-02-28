'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDownUp, Download } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';
import { ToastContainer, useToast } from '@/components/ui/Toast';

type SortKey = 'executedAt' | 'type' | 'symbol' | 'quantity' | 'price';

export default function TransactionsPage() {
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'BUY' | 'SELL'>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('executedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setLoading(true);

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (typeFilter !== 'ALL') params.set('type', typeFilter);
    if (query.trim()) params.set('symbol', query.trim().toUpperCase());

    api.get(`/api/trade/history?${params.toString()}`)
      .then((res) => {
        setItems(res.data.data || []);
        setTotalPages(Number(res.data?.meta?.totalPages || 1));
      })
      .finally(() => setLoading(false));
  }, [page, limit, typeFilter, query]);

  const rows = useMemo(() => {
    const data = [...items];

    data.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const comp = sortKey === 'executedAt'
        ? new Date(av).getTime() - new Date(bv).getTime()
        : typeof av === 'string'
          ? String(av).localeCompare(String(bv))
          : Number(av) - Number(bv);
      return sortDir === 'asc' ? comp : -comp;
    });

    return data;
  }, [items, sortKey, sortDir]);

  const setSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortKey(key);
    setSortDir('desc');
  };

  const header = (label: string, key: SortKey, align: 'left' | 'right' = 'left') => (
    <button onClick={() => setSort(key)} type="button" className={`inline-flex items-center gap-1 ${align === 'right' ? 'ml-auto' : ''}`}>
      {label}
      <ArrowDownUp className="w-3.5 h-3.5" />
    </button>
  );

  const exportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'ALL') params.set('type', typeFilter);
      if (query.trim()) params.set('symbol', query.trim().toUpperCase());

      const res = await api.get(`/api/trade/history/export?${params.toString()}`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'trade-history.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV exported successfully');
    } catch {
      toast.error('Failed to export CSV');
    }
  };

  return (
    <div className="p-6 space-y-4">
      <ToastContainer toasts={toast.toasts} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Transactions</h1>
          <p className="text-sm text-text-secondary">Full trade ledger with server pagination and CSV export.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            id="transactions-symbol-filter"
            name="transactionsSymbolFilter"
            className="trading-input min-w-[200px]"
            placeholder="Filter by symbol"
            value={query}
            onChange={(e) => { setPage(1); setQuery(e.target.value); }}
          />
          <div className="flex bg-bg-secondary border border-border-primary rounded-lg p-1">
            {(['ALL', 'BUY', 'SELL'] as const).map((f) => (
              <button
                key={f}
                onClick={() => { setPage(1); setTypeFilter(f); }}
                className={`px-3 py-1.5 text-xs rounded-md ${typeFilter === f ? 'bg-accent-blue text-white' : 'text-text-muted'}`}
              >
                {f}
              </button>
            ))}
          </div>
          <button onClick={exportCsv} className="px-3 py-2 text-sm rounded-lg border border-border-primary bg-bg-secondary hover:border-border-secondary inline-flex items-center gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-12 rounded-xl skeleton" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold">No transactions found</p>
          <p className="text-sm text-text-secondary mt-1">Execute a trade or widen your filters.</p>
        </div>
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="trading-table text-sm">
              <thead>
                <tr>
                  <th>{header('Time', 'executedAt')}</th>
                  <th>{header('Type', 'type')}</th>
                  <th>{header('Symbol', 'symbol')}</th>
                  <th className="text-right">{header('Qty', 'quantity', 'right')}</th>
                  <th className="text-right">{header('Price', 'price', 'right')}</th>
                  <th className="text-right">Net</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t._id}>
                    <td>{new Date(t.executedAt).toLocaleString('en-IN')}</td>
                    <td>
                      <span className={`px-2 py-1 rounded-md text-xs border ${t.type === 'BUY' ? 'text-profit border-profit/30 bg-profit/10' : 'text-loss border-loss/30 bg-loss/10'}`}>
                        {t.type}
                      </span>
                    </td>
                    <td>{t.symbol}</td>
                    <td className="text-right mono">{t.quantity}</td>
                    <td className="text-right mono">{formatCurrency(Number(t.price || 0))}</td>
                    <td className="text-right mono">{formatCurrency(Number(t.netAmount || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-border-primary disabled:opacity-50"
            >
              Prev
            </button>
            <span className="text-sm text-text-secondary">Page {page} of {totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-border-primary disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function formatCurrency(value: number, _currency = 'INR'): string {
  if (Number.isNaN(value)) return 'Rs 0.00';
  if (Math.abs(value) >= 10000000) return `Rs ${(value / 10000000).toFixed(2)}Cr`;
  if (Math.abs(value) >= 100000) return `Rs ${(value / 100000).toFixed(2)}L`;
  const n = Number(value || 0);
  const abs = Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sign = n < 0 ? '-' : '';
  return `${sign}Rs ${abs}`;
}

export function formatNumber(value: number): string {
  if (Number.isNaN(value)) return '0';
  if (value >= 1e7) return `${(value / 1e7).toFixed(2)}Cr`;
  if (value >= 1e5) return `${(value / 1e5).toFixed(2)}L`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString('en-IN');
}

export function formatPercent(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}
